"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { MIN_A_SEGUIR } from "@/lib/player/estacao";
import { acaoAnterior, moverItem, proximasDaFila, removerDaLista } from "@/lib/player/fila";
import { capaGerada, type FaixaListada } from "@/lib/radio/rules";
import { salvarPosicao } from "@/lib/radio/continuar-local";
import { createUrlCache } from "@/lib/player/url-cache";
import { lerPreferencias } from "@/lib/preferencias/cliente";
import { camadaAudio } from "@/lib/player/camada-audio";
import { criarGanho } from "@/lib/player/ganho";
import { usePainelEq } from "@/lib/player/painel-eq";
import { resolverAudioBaseUrl } from "@/lib/audio/base-url";
import { proximaParaPreparar } from "@/lib/player/preparar";
import { registrarSom } from "@/lib/rum/cliente";
import { registrarPausa } from "@/lib/rum/pausas";
import { marcarChegada, origemAgora } from "@/lib/listen/origem-cliente";
import type { OrigemEscuta } from "@/lib/listen/origem";

export type FaixaTocavel = FaixaListada;
export type EstadoPlayer = "parado" | "carregando" | "tocando" | "erro" | "limite";
export type TipoReacao = "like" | "save" | "support";

type Acoes = {
  atual: FaixaTocavel | null;
  estado: EstadoPlayer;
  fila: FaixaTocavel[];
  /** `continuo`: ao fim da fila volta ao começo (Player On), sem repetir a mesma faixa em sequência. */
  tocar: (faixa: FaixaTocavel, fila?: FaixaTocavel[], continuo?: boolean, inicio?: number) => void;
  /** Id do usuário (conta ou visitante anônimo) quando há sessão; serve para saber se a faixa é dele. */
  usuarioId: string | null;
  alternar: () => void;
  proxima: () => void;
  anterior: () => void;
  buscar: (segundos: number) => void;
  /** Reordena a fila real (índices da lista `fila`). */
  moverNaFila: (de: number, para: number) => void;
  /** Tira da fila uma faixa que não está tocando. */
  removerDaFila: (id: string) => void;
  aberto: boolean;
  abrir: (v: boolean) => void;
  reacoes: Record<TipoReacao, Set<string>>;
  /** Alterna uma reação; devolve false se precisar de login. */
  reagir: (tipo: TipoReacao, faixaId: string) => Promise<"ok" | "login" | "erro">;
};
type Tempo = { atual: number; duracao: number };

const AcoesCtx = createContext<Acoes | null>(null);
const TempoCtx = createContext<Tempo>({ atual: 0, duracao: 0 });

export function usePlayer(): Acoes {
  const c = useContext(AcoesCtx);
  if (!c) throw new Error("usePlayer fora do PlayerProvider");
  return c;
}
export const useTempo = () => useContext(TempoCtx);

const lufsPorFaixa = new Map<string, number | null>();
const BASE_PROXY = resolverAudioBaseUrl(process.env.NEXT_PUBLIC_AUDIO_BASE_URL);
// Áudio que o Web Audio pode ler: o proxy (responde CORS) ou o mesmo domínio (faixas de demonstração das prévias).
const ehProxy = (url: string) => {
  if (BASE_PROXY && url.startsWith(`${BASE_PROXY}/`)) return true;
  try {
    return new URL(url, location.href).origin === location.origin;
  } catch {
    return false;
  }
};

// Cota diária do B2: uma URL assinada por faixa, reusada (decisão 22 do DECISIONS.md).
const cache = createUrlCache(async (id) => {
  const r = await fetch(`/api/tracks/${id}/play`);
  if (!r.ok) throw new Error(String(r.status));
  const j = (await r.json()) as { url: string; expiresAt: number; loudnessLufs?: number | null };
  lufsPorFaixa.set(id, j.loudnessLufs ?? null);
  return { url: j.url, expiresAt: j.expiresAt };
});

const vazio = (): Record<TipoReacao, Set<string>> => ({ like: new Set(), save: new Set(), support: new Set() });

/**
 * Player único e persistente (vive no layout): um <audio> com preload="none", no máx. 1 nova tentativa em erro do
 * bucket. Heartbeat de escuta a cada 10 s. Aos 70% da faixa, prepara a próxima (#354): URL pronta e proxy aquecido.
 */
// Painel do equalizador: código baixado só na 1ª abertura.
const PainelEq = dynamic(() => import("@/components/painel-eq").then((m) => m.PainelEq), { ssr: false });
function PainelEqSob() {
  const { aberto } = usePainelEq();
  const [usado, setUsado] = useState(false);
  if (aberto && !usado) setUsado(true); // monta na 1ª abertura e mantém
  return usado ? <PainelEq /> : null;
}

// Player em tela cheia (com fila, compartilhar e reações): fora do JS do caminho crítico de toda página. O código
// é pré-carregado quando a 1ª faixa começa (o toque no mini player não espera rede) e o diálogo monta na 1ª abertura.
const carregarPlayerCheio = () => import("@/components/player-cheio").then((m) => m.PlayerCheio);
const PlayerCheio = dynamic(carregarPlayerCheio, { ssr: false });
function PlayerCheioSob({ aberto, temFaixa }: { aberto: boolean; temFaixa: boolean }) {
  const [usado, setUsado] = useState(false);
  if (aberto && !usado) setUsado(true); // monta na 1ª abertura e mantém
  useEffect(() => {
    if (temFaixa) void carregarPlayerCheio().catch(() => {});
  }, [temFaixa]);
  return usado ? <PlayerCheio /> : null;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const ganho = useRef<ReturnType<typeof criarGanho> | null>(null);
  const carregada = useRef<string | null>(null);
  const tentou = useRef(false);
  const evento = useRef<string | null>(null);
  /** #427: de onde veio o play (tela do pedido); próxima/anterior da fila herdam a origem. */
  const origem = useRef<OrigemEscuta | null>(null);
  const interno = useRef(false);
  useEffect(() => marcarChegada(), []);
  const logado = useRef(true);
  const continuo = useRef(false);
  const inicio = useRef(0);
  const salvoEm = useRef(0);
  const preparada = useRef<string | null>(null);
  /** O ouvinte (ou o próprio player, ao trocar de faixa) pediu a pausa; senão ela é registrada (#385). */
  const pedida = useRef(false);
  const posicaoEm = useRef(0);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [atual, setAtual] = useState<FaixaTocavel | null>(null);
  const [fila, setFila] = useState<FaixaTocavel[]>([]);
  const [estado, setEstado] = useState<EstadoPlayer>("parado");
  const [tempo, setTempo] = useState<Tempo>({ atual: 0, duracao: 0 });
  const [aberto, abrir] = useState(false);
  const [reacoes, setReacoes] = useState(vazio);
  const reacoesRef = useRef(reacoes);
  const refs = useRef({ atual, fila });
  useEffect(() => {
    refs.current = { atual, fila };
    reacoesRef.current = reacoes;
  });

  // Reações do usuário (uma leitura; 401 = deslogado, segue vazio).
  useEffect(() => {
    let vivo = true;
    fetch("/api/reacoes")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { like: string[]; save: string[]; support: string[]; userId?: string } | null) => {
        if (vivo && j?.userId) setUsuarioId(j.userId);
        if (vivo && j) setReacoes({ like: new Set(j.like), save: new Set(j.save), support: new Set(j.support) });
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  // Cor ambiente da faixa atual (base marinho + âmbar mantidos pelo CSS).
  useEffect(() => {
    document.body.style.setProperty("--ambiente", atual ? capaGerada(atual.title).cor : "#e89a3c");
  }, [atual]);

  // Heartbeat só enquanto toca. O servidor mede e valida; aqui apenas avisamos.
  const atualId = atual?.id;
  useEffect(() => {
    if (estado !== "tocando" || !atualId || !logado.current) return;
    const post = (url: string, corpo: object) =>
      fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const batida = async () => {
      try {
        if (!evento.current) {
          const r = await post("/api/listen/start", { trackId: atualId, ...(origem.current ?? {}) });
          if (r.status === 401) logado.current = false;
          if (r.ok) evento.current = ((await r.json()) as { eventId: string }).eventId;
          return;
        }
        const r = await post("/api/listen/beat", { eventId: evento.current });
        if (r.status === 401) logado.current = false;
        if (r.status === 404) evento.current = null;
      } catch {
        /* escuta não pontua, o áudio segue */
      }
    };
    void batida();
    const t = setInterval(() => void batida(), 10_000);
    return () => {
      clearInterval(t);
      evento.current = null; // pausa encerra o evento
    };
  }, [estado, atualId]);

  const carregarETocar = useCallback(async (id: string, forcar = false) => {
    const el = audio.current;
    if (!el) return;
    const pedido = performance.now();
    try {
      if (carregada.current !== id || forcar) {
        // URL já em mãos (preparada antes do fim da anterior): troca síncrona, sem esperar rede. Com a tela apagada,
        // o silêncio de uma ida ao servidor deixa o Android congelar a aba e a rádio para na troca de faixa (#385).
        const pronta = forcar ? null : cache.peek(id);
        if (!pronta) {
          setEstado("carregando");
          if (document.visibilityState === "hidden") registrarPausa("sem-url", ganho.current?.estado() ?? "sem-grafo");
        }
        const url = pronta ?? (await cache.get(id, forcar));
        ganho.current ??= criarGanho(el, (estado) => registrarPausa("meio", estado));
        ganho.current.preparar(url, ehProxy(url));
        ganho.current.aplicar(lufsPorFaixa.get(id), ehProxy(url));
        el.src = url;
        carregada.current = id;
      }
      // Retomada: com metadados já carregados o ponto vale agora; senão, em onLoadedMetadata.
      if (inicio.current > 0 && el.readyState >= 1) {
        el.currentTime = inicio.current;
        inicio.current = 0;
      }
      await el.play();
      registrarSom(performance.now() - pedido);
    } catch (e) {
      // AbortError: outra faixa foi pedida antes desta começar (troca rápida), não é falha.
      if (e instanceof DOMException && e.name === "AbortError") return;
      if (e instanceof DOMException && e.name === "NotAllowedError") registrarPausa("play-recusado", ganho.current?.estado() ?? "sem-grafo");
      setEstado("erro");
    }
  }, []);

  // Ajustes › Normalizar volume: reaplica o ganho na faixa atual.
  useEffect(() => {
    const reaplicar = () => {
      const id = carregada.current;
      if (id && ganho.current && audio.current?.src) ganho.current.aplicar(lufsPorFaixa.get(id), ehProxy(audio.current.src));
    };
    window.addEventListener("radioon:prefs", reaplicar);
    return () => window.removeEventListener("radioon:prefs", reaplicar);
  }, []);

  // Guarda o ponto exato da faixa atual (Continue ouvindo). Chamado a cada ~5 s, na pausa e ao sair.
  const guardarPonto = useCallback((fim = false) => {
    const el = audio.current;
    const a = refs.current.atual;
    if (!el || !a || carregada.current !== a.id) return;
    if (!fim && el.currentTime < 1) return;
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (a.durationSec ?? 0);
    salvarPosicao(a, fim ? 0 : el.currentTime, dur);
    salvoEm.current = el.currentTime;
  }, []);
  useEffect(() => {
    const sair = () => guardarPonto();
    window.addEventListener("pagehide", sair);
    return () => window.removeEventListener("pagehide", sair);
  }, [guardarPonto]);

  const tocar = useCallback(
    (faixa: FaixaTocavel, novaFila?: FaixaTocavel[], seguido = false, desde = 0) => {
      const el = audio.current;
      if (!interno.current || !origem.current) origem.current = origemAgora();
      interno.current = false;
      camadaAudio.principalTocou(); // pedido explícito: prévias param e nada é devolvido depois (#404)
      if (refs.current.atual?.id === faixa.id && el && carregada.current === faixa.id) {
        if (desde > 0) el.currentTime = desde;
        if (el.paused) void el.play().catch(() => setEstado("erro"));
        else if (desde <= 0) {
          pedida.current = true;
          el.pause();
        }
        return;
      }
      if (el && !el.paused) pedida.current = true; // a troca de src pausa a anterior
      tentou.current = false;
      inicio.current = desde;
      setAtual(faixa);
      if (novaFila) {
        setFila(novaFila);
        continuo.current = seguido;
      }
      setTempo({ atual: 0, duracao: faixa.durationSec ?? 0 });
      void carregarETocar(faixa.id);
    },
    [carregarETocar],
  );

  const alternar = useCallback(() => {
    const el = audio.current;
    const { atual: a } = refs.current;
    if (!el || !a) return;
    if (!el.paused) {
      pedida.current = true;
      el.pause();
    } else {
      tentou.current = false;
      void carregarETocar(a.id);
    }
  }, [carregarETocar]);

  // Uma camada de áudio (#404): prévias pausam a principal e a devolvem ao fim; outra aba tocando pausa esta.
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    return camadaAudio.registrarPrincipal({
      el,
      pausar: () => {
        pedida.current = true;
        el.pause();
      },
      retomar: () => {
        if (el.paused && refs.current.atual) alternar();
      },
    });
  }, [alternar]);

  /**
   * Estação contínua (#455): o Player On nunca para. Pede à estação faixas depois da fila do contexto (mesmo artista,
   * gênero/clima, programação) e as anexa; sem novidade, a fila passa a girar (rádio contínua). Uma fila só.
   */
  const pedindoEstacao = useRef(false);
  const completarEstacao = useCallback(async (): Promise<FaixaTocavel[]> => {
    const { atual: a, fila: f } = refs.current;
    if (!a || pedindoEstacao.current) return [];
    pedindoEstacao.current = true;
    try {
      const ids = f.map((x) => x.id).slice(-150).join(",");
      const r = await fetch(`/api/estacao/continuacao?de=${encodeURIComponent(a.id)}&excluir=${encodeURIComponent(ids)}`);
      const novas: FaixaTocavel[] = r.ok ? ((await r.json()) as { faixas?: FaixaTocavel[] }).faixas ?? [] : [];
      if (refs.current.atual?.id !== a.id && novas.length === 0) return [];
      if (novas.length === 0) {
        continuo.current = true; // catálogo todo na fila: gira em vez de parar
        return [];
      }
      setFila((atualFila) => [...atualFila, ...novas.filter((n) => !atualFila.some((x) => x.id === n.id))]);
      refs.current = { ...refs.current, fila: [...refs.current.fila, ...novas] };
      return novas;
    } catch {
      return [];
    } finally {
      pedindoEstacao.current = false;
    }
  }, []);

  const vizinha = useCallback(
    (passo: 1 | -1) => {
      const { atual: a, fila: f } = refs.current;
      if (!a) return false;
      const i = f.findIndex((x) => x.id === a.id);
      let prox = i >= 0 ? f[i + passo] : undefined;
      // Rádio contínua: depois da última volta à primeira (nunca a mesma faixa em sequência).
      if (!prox && passo === 1 && continuo.current && f.length > 1) prox = f[0];
      if (!prox && passo === 1) {
        // Fim da fila do contexto: segue a estação sem parar.
        void completarEstacao().then((novas) => {
          const n = novas[0] ?? (refs.current.fila.length > 1 ? refs.current.fila[0] : undefined);
          if (n && n.id !== refs.current.atual?.id) {
            interno.current = true;
            tocar(n);
          }
        });
        return true;
      }
      if (!prox || prox.id === a.id) return false;
      interno.current = true;
      tocar(prox);
      return true;
    },
    [tocar, completarEstacao],
  );

  // Mantém "A seguir" cheio: com menos de 3 faixas depois da atual (e sem rádio girando), a estação completa a fila.
  useEffect(() => {
    if (!atualId || continuo.current) return;
    if (proximasDaFila(fila, atualId, MIN_A_SEGUIR).length >= MIN_A_SEGUIR) return;
    void completarEstacao();
  }, [atualId, fila, completarEstacao]);
  const proxima = useCallback(() => void vizinha(1), [vizinha]);
  const anterior = useCallback(() => {
    const el = audio.current;
    const { atual: a, fila: f } = refs.current;
    const acao = acaoAnterior(f, a?.id ?? null, el?.currentTime ?? 0);
    if (acao.tipo === "tocar") {
      interno.current = true;
      tocar(acao.faixa);
    } else if (el) el.currentTime = 0;
  }, [tocar]);

  const buscar = useCallback((s: number) => {
    const el = audio.current;
    if (el && Number.isFinite(s)) el.currentTime = Math.max(0, s);
  }, []);

  const moverNaFila = useCallback((de: number, para: number) => setFila((f) => moverItem(f, de, para)), []);
  const removerDaFila = useCallback((id: string) => setFila((f) => removerDaLista(f, id, refs.current.atual?.id ?? null)), []);

  const reagir = useCallback<Acoes["reagir"]>(async (tipo, faixaId) => {
    const ligada = !reacoesRef.current[tipo].has(faixaId);
    try {
      const r = await fetch(`/api/tracks/${faixaId}/reacao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: tipo, on: ligada }),
      });
      if (r.status === 401) return "login";
      if (!r.ok) return "erro";
      setReacoes((prev) => {
        const s = new Set(prev[tipo]);
        if (ligada) s.add(faixaId);
        else s.delete(faixaId);
        return { ...prev, [tipo]: s };
      });
      return "ok";
    } catch {
      return "erro";
    }
  }, []);

  // Tela de bloqueio / fones: título, artista e controles.
  useEffect(() => {
    if (!atual || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: atual.title, artist: atual.artistName });
    navigator.mediaSession.setActionHandler("play", alternar);
    navigator.mediaSession.setActionHandler("pause", alternar);
    navigator.mediaSession.setActionHandler("nexttrack", proxima);
    navigator.mediaSession.setActionHandler("previoustrack", anterior);
    try {
      navigator.mediaSession.setActionHandler("seekto", (d) => {
        if (audio.current && d.seekTime !== undefined) audio.current.currentTime = d.seekTime;
      });
    } catch {
      /* navegador sem "seekto" */
    }
  }, [atual, alternar, proxima, anterior]);

  // Estado e posição na tela de bloqueio (#385): o sistema sabe que há mídia ativa e não trata a aba como parada.
  function sessao(el: HTMLAudioElement, forcar = false) {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = el.paused ? "paused" : "playing";
    if (!forcar && Math.abs(el.currentTime - posicaoEm.current) < 5) return;
    posicaoEm.current = el.currentTime;
    const d = el.duration;
    if (!Number.isFinite(d) || d <= 0 || el.currentTime > d) return;
    try {
      navigator.mediaSession.setPositionState?.({ duration: d, position: el.currentTime, playbackRate: el.playbackRate || 1 });
    } catch {
      /* valores fora do intervalo durante a troca */
    }
  }

  // Play instantâneo (#354): aos 70% da faixa, busca a URL da próxima (some a ida ao servidor no toque) e pede 1 byte ao
  // proxy, que traz o arquivo do B2 ao cache (KV) antes da troca. Uma vez por faixa; só com reprodução contínua ligada.
  function prepararProxima(agora: number, duracao: number) {
    const { atual: a, fila: f } = refs.current;
    if (!a || preparada.current === a.id || !lerPreferencias().continua) return;
    const prox = proximaParaPreparar(f, a.id, agora, duracao, continuo.current, document.visibilityState === "hidden");
    if (!prox) return;
    preparada.current = a.id;
    void cache
      .get(prox.id)
      .then((url) => {
        if (BASE_PROXY && url.startsWith(`${BASE_PROXY}/`)) return fetch(url, { headers: { Range: "bytes=0-0" } });
      })
      .catch(() => {
        /* sem preparo: o toque segue o caminho normal */
      });
  }

  function aoErrar() {
    // 403/429 do bucket: uma nova tentativa com URL nova; depois, aviso de limite.
    const a = refs.current.atual;
    if (!a) return;
    if (!tentou.current) {
      tentou.current = true;
      void carregarETocar(a.id, true);
    } else setEstado("limite");
  }

  const acoes = useMemo<Acoes>(
    () => ({ atual, estado, fila, tocar, usuarioId, alternar, proxima, anterior, buscar, moverNaFila, removerDaFila, aberto, abrir, reacoes, reagir }),
    [atual, estado, fila, tocar, usuarioId, alternar, proxima, anterior, buscar, moverNaFila, removerDaFila, aberto, reacoes, reagir],
  );

  return (
    <AcoesCtx.Provider value={acoes}>
      <TempoCtx.Provider value={tempo}>
        {children}
        <PlayerCheioSob aberto={aberto} temFaixa={atual !== null} />
        <PainelEqSob />
      </TempoCtx.Provider>
      <audio
        ref={audio}
        preload="none"
        onPlay={(e) => {
          pedida.current = false;
          camadaAudio.principalTocou();
          sessao(e.currentTarget, true);
          setEstado("tocando");
        }}
        onPause={(e) => {
          const el = e.currentTarget;
          sessao(el, true);
          if (!pedida.current && !el.ended) registrarPausa("meio", ganho.current?.estado() ?? "sem-grafo");
          pedida.current = false;
          setEstado((x) => (x === "tocando" ? "parado" : x));
          if (!el.ended) guardarPonto();
        }}
        onTimeUpdate={(e) => {
          // Ler antes: dentro do updater o currentTarget já é null e derrubava a página ao tocar.
          const agora = e.currentTarget.currentTime;
          if (Math.abs(agora - salvoEm.current) >= 5) guardarPonto();
          prepararProxima(agora, e.currentTarget.duration);
          sessao(e.currentTarget);
          setTempo((t) => ({ ...t, atual: agora }));
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d)) setTempo((t) => ({ ...t, duracao: d }));
          sessao(e.currentTarget, true);
          if (inicio.current > 0) {
            e.currentTarget.currentTime = inicio.current;
            inicio.current = 0;
          }
        }}
        onEnded={() => {
          guardarPonto(true);
          evento.current = null;
          setEstado("parado");
          // Configurações › Reprodução contínua (desligada: para ao fim da faixa).
          if (!lerPreferencias().continua || !vizinha(1)) setTempo((t) => ({ ...t, atual: 0 }));
        }}
        onError={aoErrar}
      />
    </AcoesCtx.Provider>
  );
}
