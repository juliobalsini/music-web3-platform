"use client";

import { CalendarHeartIcon as CalendarHeart, CheckIcon as Check, EyeSlashIcon as EyeOff, DotsSixVerticalIcon as GripVertical, DotsThreeIcon as MoreHorizontal, PauseIcon as Pause, PlusIcon as Plus, MagnifyingGlassIcon as Search, StarIcon as Star, TrashIcon as Trash2, ArrowUUpLeftIcon as Undo2 } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { flushSync } from "react-dom";

import { adicionarFaixaA, criarRascunho, curarFaixa, marcarTema, publicar, removerFaixaDe, reordenarFaixas, salvarDetalhes } from "@/app/playlist/actions";
import { Capa } from "@/components/capa";
import { CapaEditor } from "@/components/capa-editor";
import { CapaPlaylist } from "@/components/capa-playlist";
import { Interruptor, PainelInferior } from "@/components/ds/interativos";
import { usePlayer, useTempo } from "@/components/player-provider";
import { campo, botao } from "@/components/ui";
import type { TemaAtual } from "@/lib/playlists/tema";
import { MIN_FAIXAS_PUBLICAR, NOTA_MAX, reordenar, type Curadoria } from "@/lib/playlists/rules";
import { destinoArraste, deveRemoverAoDeslizar, faixasDaAba, generoPredominante, inicioDaPrevia, PREVIA_SEGUNDOS, progressoPublicar } from "@/lib/playlists/sugestoes";
import { EVENTO, lerLocal } from "@/lib/radio/continuar-local";
import { CLIMAS, rotuloClima, type ClimaId } from "@/lib/radio/generos";
import { climaAgora } from "@/lib/radio/home";
import { buscar, formatDuracao, type FaixaListada } from "@/lib/radio/rules";

export type FaixaEditor = FaixaListada;

/** Tempo do "Desfazer" depois de remover uma faixa. */
const DESFAZER_MS = 6000;
/** Segurar a linha por este tempo abre as opções (⋯). */
const SEGURAR_MS = 500;
const POR_TRILHO = 12;

/** Ids das faixas ouvidas recentemente neste aparelho (histórico do "Continue ouvindo"). */
function useRecentes(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENTO, cb);
      return () => window.removeEventListener(EVENTO, cb);
    },
    () => lerLocal().filter((a) => a.tipo === "faixa").map((a) => a.id).join(","),
    () => "",
  );
}

/** Para a prévia ao chegar a 15 s (componente à parte: só ele re-renderiza a cada atualização do tempo). */
function FimDaPrevia({ previa, aoFim }: { previa: { id: string; ate: number } | null; aoFim: () => void }) {
  const { atual } = useTempo();
  const { atual: faixa, estado } = usePlayer();
  useEffect(() => {
    if (!previa) return;
    if (faixa?.id !== previa.id) return aoFim();
    if (estado === "tocando" && atual >= previa.ate) aoFim();
  }, [previa, faixa, estado, atual, aoFim]);
  return null;
}

const semMovimento = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.movimento === "reduzido";

/** A capa "voa" da sugestão até a linha nova (280 ms, WAAPI); com reduzir movimento (sistema ou app), nada voa. */
function voar(origem: Element | null, destino: Element | null) {
  if (!origem || !destino || semMovimento()) return;
  const a = origem.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  // Voa só a arte (sem o botão), num contêiner fora da árvore de acessibilidade.
  const clone = document.createElement("div");
  clone.appendChild((origem.firstElementChild ?? origem).cloneNode(true));
  Object.assign(clone.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: "0", zIndex: "60", pointerEvents: "none", borderRadius: "8px", overflow: "hidden" });
  clone.setAttribute("aria-hidden", "true");
  document.body.appendChild(clone);
  const alvo = destino as HTMLElement;
  alvo.style.opacity = "0";
  const anim = clone.animate(
    [
      { transform: "translate(0,0) scale(1)", boxShadow: "0 12px 24px -8px rgba(0,0,0,.6)" },
      { transform: `translate(${b.left - a.left}px,${Math.max(b.top, 8) - a.top}px) scale(${b.width / a.width})`, boxShadow: "0 2px 6px -2px rgba(0,0,0,.4)" },
    ],
    { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
  anim.onfinish = anim.oncancel = () => {
    clone.remove();
    alvo.style.opacity = "";
  };
}

type Trilho = { id: string; titulo: string; faixas: FaixaEditor[] };

/**
 * Editor de playlist v3 (#442): página única, sem gaveta. Capa (mosaico automático), título e descrição no lugar →
 * Faixas (alça arrasta e reordena; deslizar para a esquerda remove, com Desfazer; segurar a linha abre as opções) →
 * busca inline → trilhos de sugestões com "+" em cada capa, que voa até a lista. Salvamento automático; o rodapé diz
 * quanto falta e vira Publicar no mínimo. `id = null`: Criar › Playlist abre na hora com um rascunho otimista; o
 * rascunho é criado (ou reaproveitado) no servidor em segundo plano e cada gravação espera por ele.
 */
export function EditorPlaylist({
  id: idInicial,
  titulo: tituloInicial,
  descricao: descricaoInicial,
  faixas: faixasIniciais,
  catalogo,
  publicada,
  capa: capaInicial = null,
  curadoria: curadoriaInicial = {},
  tema = null,
  marcadaNoTema = false,
  faixasDoTema = [],
  emAlta = [],
}: {
  /** null = rascunho otimista ainda sem linha no banco (Criar › Playlist). */
  id: string | null;
  titulo: string;
  descricao: string;
  faixas: FaixaEditor[];
  catalogo: FaixaEditor[];
  publicada: boolean;
  capa?: string | null;
  curadoria?: Record<string, Curadoria>;
  /** Tema desta semana (null = sem selo nem trilho do tema). */
  tema?: TemaAtual | null;
  marcadaNoTema?: boolean;
  /** Ids das faixas das playlists marcadas no tema desta semana (trilho "Tema da semana"). */
  faixasDoTema?: string[];
  /** Ids das faixas em alta (trilho "Em alta"). */
  emAlta?: string[];
}) {
  const router = useRouter();
  const player = usePlayer();
  const [id, setId] = useState(idInicial);
  const [titulo, setTitulo] = useState(tituloInicial);
  const [capa, setCapa] = useState(capaInicial);
  const [descricao, setDescricao] = useState(descricaoInicial);
  const [faixas, setFaixas] = useState(faixasIniciais);
  const [estado, setEstado] = useState<"salvo" | "salvando" | "erro">("salvo");
  const [aviso, setAviso] = useState<string | null>(null);
  const [falhaCriar, setFalhaCriar] = useState(false);
  const [consulta, setConsulta] = useState("");
  const [novas, setNovas] = useState<Set<string>>(() => new Set());
  const [previa, setPrevia] = useState<{ id: string; ate: number } | null>(null);
  const [desfazer, setDesfazer] = useState<{ faixa: FaixaEditor; indice: number; cura: Curadoria } | null>(null);
  const [pendente, iniciar] = useTransition();
  const primeira = useRef(true);
  const recentes = useRecentes();
  const [agora] = useState(() => Date.now());
  const [curadoria, setCuradoria] = useState(curadoriaInicial);
  const [curando, setCurando] = useState<FaixaEditor | null>(null);
  const [nota, setNota] = useState("");
  const [salvandoNota, setSalvandoNota] = useState(false);
  const [noTema, setNoTema] = useState(marcadaNoTema);
  const [marcandoTema, setMarcandoTema] = useState(false);
  /** Clima escolhido (opcional): alimenta o trilho "Agora combina com…". */
  const [clima, setClima] = useState<ClimaId | null>(null);
  const linhas = useRef(new Map<string, HTMLElement>());

  // Rascunho otimista: a chave nasce com a tela (montar duas vezes ou repetir nunca cria duas playlists, #385).
  const [chave] = useState(() => crypto.randomUUID());
  const idRef = useRef(idInicial);
  const criando = useRef<Promise<string | null> | null>(null);
  const garantirId = useCallback((): Promise<string | null> => {
    if (idRef.current) return Promise.resolve(idRef.current);
    criando.current ??= criarRascunho(chave)
      .then((r) => (r.ok ? r.id : null))
      .catch(() => null)
      .then((novo) => {
        if (!novo) {
          criando.current = null;
          setFalhaCriar(true);
          return null;
        }
        idRef.current = novo;
        setId(novo);
        setFalhaCriar(false);
        // Troca a URL sem remontar (o estado local continua): recarregar ou voltar reabre este rascunho.
        window.history.replaceState(null, "", `/playlist/${novo}`);
        return novo;
      });
    return criando.current;
  }, [chave]);
  useEffect(() => {
    if (!idInicial) void garantirId();
  }, [idInicial, garantirId]);

  // Salvamento automático: espera 800 ms sem digitar.
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (titulo.trim() === "") return;
    const t = setTimeout(async () => {
      const alvo = await garantirId();
      const r = alvo ? await salvarDetalhes(alvo, titulo, descricao) : { ok: false };
      setEstado(r.ok ? "salvo" : "erro");
    }, 800);
    return () => clearTimeout(t);
  }, [garantirId, titulo, descricao]);

  useEffect(() => {
    if (!desfazer) return;
    const t = setTimeout(() => setDesfazer(null), DESFAZER_MS);
    return () => clearTimeout(t);
  }, [desfazer]);

  const naPlaylist = new Set(faixas.map((f) => f.id));
  const busca = consulta.trim();
  const resultados = busca.length >= 2 ? buscar(catalogo, busca, (f) => [f.title, f.artistName]).slice(0, 8) : [];
  const progresso = progressoPublicar(faixas.length, MIN_FAIXAS_PUBLICAR);
  const generoBase = generoPredominante(faixasIniciais);
  const trilhos = useMemo<Trilho[]>(() => {
    const porId = new Map(catalogo.map((f) => [f.id, f]));
    const deIds = (ids: readonly string[]) => [...new Set(ids)].flatMap((i) => porId.get(i) ?? []).slice(0, POR_TRILHO);
    const base = { fixas: new Set<string>(), clima: clima ?? climaAgora(agora), genero: generoBase, recentes: [], curtidas: new Set<string>(), tema: [], limite: POR_TRILHO };
    const alta = deIds(emAlta);
    return [
      tema ? { id: "tema", titulo: `Tema da semana · ${tema.titulo}`, faixas: deIds(faixasDoTema) } : null,
      clima ? { id: "clima", titulo: `Agora combina com ${rotuloClima(clima)}`, faixas: catalogo.filter((f) => f.mood === clima).slice(0, POR_TRILHO) } : null,
      { id: "curtiu", titulo: "Que você curtiu", faixas: catalogo.filter((f) => player.reacoes.like.has(f.id)).slice(0, POR_TRILHO) },
      { id: "recentes", titulo: "Ouvidas há pouco", faixas: deIds(recentes ? recentes.split(",") : []) },
      alta.length > 0 ? { id: "alta", titulo: "Em alta", faixas: alta } : { id: "sugestoes", titulo: "Sugestões", faixas: faixasDaAba("sugestoes", catalogo, base) },
    ].filter((t): t is Trilho => !!t && t.faixas.length > 0);
  }, [catalogo, agora, clima, generoBase, emAlta, tema, faixasDoTema, player.reacoes.like, recentes]);

  async function adicionar(f: FaixaEditor, origem: Element | null) {
    if (naPlaylist.has(f.id)) return;
    setAviso(null);
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(12);
    flushSync(() => {
      setFaixas((l) => (l.some((x) => x.id === f.id) ? l : [...l, f]));
      setNovas((s) => new Set(s).add(f.id));
    });
    voar(origem, linhas.current.get(f.id)?.querySelector("[data-capa]") ?? null);
    const alvo = await garantirId();
    const r = alvo ? await adicionarFaixaA(alvo, f.id) : { ok: false as const, erro: "Não foi possível adicionar agora." };
    if (!r.ok) {
      setFaixas((l) => l.filter((x) => x.id !== f.id));
      setAviso(r.erro);
    }
  }
  async function remover(f: FaixaEditor) {
    const antes = faixas;
    const indice = antes.findIndex((x) => x.id === f.id);
    if (indice < 0) return;
    setFaixas((l) => l.filter((x) => x.id !== f.id));
    setDesfazer({ faixa: f, indice, cura: curaDe(f.id) });
    const alvo = await garantirId();
    const r = alvo ? await removerFaixaDe(alvo, f.id) : { ok: false as const, erro: "Não foi possível remover agora." };
    if (!r.ok) {
      setFaixas(antes);
      setDesfazer(null);
      setAviso(r.erro);
    }
  }
  async function desfazerRemocao() {
    const d = desfazer;
    const alvo = idRef.current;
    if (!d || !alvo) return;
    setDesfazer(null);
    const antes = faixas;
    const nova = [...faixas];
    nova.splice(Math.min(d.indice, nova.length), 0, d.faixa);
    setFaixas(nova);
    const r = await adicionarFaixaA(alvo, d.faixa.id);
    if (!r.ok) {
      setFaixas(antes);
      setAviso(r.erro);
      return;
    }
    // Volta à posição de antes e recupera nota, destaque e ocultar.
    if (d.indice < nova.length - 1) await reordenarFaixas(alvo, nova.map((f) => f.id));
    if (d.cura.note || d.cura.featured || d.cura.hidden) await curarFaixa(alvo, d.faixa.id, d.cura);
  }
  async function salvarOrdem(antes: FaixaEditor[], nova: FaixaEditor[]) {
    if (antes.map((f) => f.id).join() === nova.map((f) => f.id).join()) return;
    const alvo = await garantirId();
    const r = alvo ? await reordenarFaixas(alvo, nova.map((f) => f.id)) : { ok: false as const, erro: "Não foi possível salvar a ordem." };
    if (!r.ok) {
      setFaixas(antes);
      setAviso(r.erro);
    }
  }
  function mover(de: number, para: number) {
    const antes = faixas;
    const nova = reordenar(faixas, de, para);
    setFaixas(nova);
    void salvarOrdem(antes, nova);
  }
  const curaDe = (trackId: string): Curadoria => curadoria[trackId] ?? { note: null, featured: false, hidden: false };
  function abrirCuradoria(f: FaixaEditor) {
    if (curando?.id === f.id) return;
    setCurando(f);
    setNota(curaDe(f.id).note ?? "");
  }
  /** Aplica na hora (otimista) e desfaz se o servidor recusar. */
  async function curar(trackId: string, mudanca: Partial<Curadoria>) {
    const antes = curaDe(trackId);
    setCuradoria((c) => ({ ...c, [trackId]: { ...antes, ...mudanca } }));
    const alvo = await garantirId();
    const r = alvo ? await curarFaixa(alvo, trackId, mudanca) : { ok: false as const, erro: "Não foi possível salvar agora." };
    if (!r.ok) {
      setCuradoria((c) => ({ ...c, [trackId]: antes }));
      setAviso(r.erro);
    }
    return r.ok;
  }
  async function salvarNota() {
    if (!curando) return;
    setSalvandoNota(true);
    const ok = await curar(curando.id, { note: nota.trim() === "" ? null : nota.trim() });
    setSalvandoNota(false);
    if (ok) setCurando(null);
  }

  function alternarPrevia(f: FaixaEditor) {
    if (previa?.id === f.id) {
      if (player.estado === "tocando") player.alternar();
      setPrevia(null);
      return;
    }
    const inicio = inicioDaPrevia(f.durationSec);
    setPrevia({ id: f.id, ate: inicio + PREVIA_SEGUNDOS });
    player.tocar(f, [f], false, inicio);
  }
  function fimDaPrevia() {
    if (previa && player.atual?.id === previa.id && player.estado === "tocando") player.alternar();
    setPrevia(null);
  }
  async function alternarTema(v: boolean) {
    setAviso(null);
    setNoTema(v);
    setMarcandoTema(true);
    const alvo = await garantirId();
    const r = alvo ? await marcarTema(alvo, v) : { ok: false as const, erro: "Não foi possível salvar agora." };
    setMarcandoTema(false);
    if (!r.ok) {
      setNoTema(!v);
      setAviso(r.erro);
    }
  }
  function aoPublicar() {
    setAviso(null);
    iniciar(async () => {
      const alvo = await garantirId();
      if (!alvo) return setAviso("Não foi possível publicar agora. Tente de novo.");
      const r = await publicar(alvo);
      if (!r.ok) return setAviso(r.erro);
      router.replace(`/playlist/${alvo}?publicada=1`);
      router.refresh();
    });
  }

  // O rodapé fica acima da navegação (`--nav-h`, zera com o teclado aberto) e do mini player, quando há algo tocando.
  const alturaRodape = player.atual ? "bottom-[calc(var(--nav-h)+5.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))]";
  const capaVisual = <CapaPlaylist titulo={titulo || tituloInicial || "Nova playlist"} faixas={faixas} capa={capa} className="aspect-square w-44 shadow-[0_16px_32px_-16px_rgba(0,0,0,0.7)]" />;
  const origemDe = (e: React.MouseEvent<HTMLElement>) => e.currentTarget.closest("li")?.querySelector("[data-origem]") ?? null;

  return (
    <div className="flex w-full flex-col gap-8 lg:max-w-2xl lg:self-center" data-testid="editor-playlist" data-nav-teclado>
      {/* Topo inline: capa em mosaico automático, título e descrição no lugar, sem caixas de formulário. */}
      <header className="flex flex-col items-center gap-4 text-center">
        {id ? (
          <CapaEditor id={id} capa={capa} titulo={titulo || tituloInicial} aoMudar={setCapa}>
            {capaVisual}
          </CapaEditor>
        ) : (
          capaVisual
        )}
        <div className="flex w-full flex-col items-center gap-0.5">
          <input
            value={titulo}
            onChange={(e) => { setEstado("salvando"); setTitulo(e.target.value); }}
            maxLength={200}
            name="titulo"
            autoComplete="off"
            placeholder="Nome da playlist…"
            aria-label="Título da playlist"
            className="w-full rounded-md bg-transparent px-1 text-center text-2xl font-bold tracking-tight text-[var(--ds-texto)] outline-none transition-colors placeholder:text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)] focus-visible:bg-[var(--ds-surface)] focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
          />
          <textarea
            value={descricao}
            onChange={(e) => { setEstado("salvando"); setDescricao(e.target.value); }}
            maxLength={500}
            rows={1}
            name="descricao"
            autoComplete="off"
            placeholder="Adicione uma descrição…"
            aria-label="Descrição da playlist"
            className="field-sizing-content min-h-11 w-full resize-none rounded-md bg-transparent px-1 py-2 text-center text-sm text-[var(--ds-texto-2)] outline-none transition-colors placeholder:text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)] focus-visible:bg-[var(--ds-surface)] focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
          />
          <p role="status" data-testid="estado-salvo" className="text-xs text-[var(--ds-texto-2)]">
            {publicada ? "Publicada · " : "Rascunho privado · "}
            {estado === "salvando" ? "salvando…" : estado === "erro" ? "não foi possível salvar" : "salvo"}
          </p>
          <ChipsClima tema={tema} noTema={noTema} desabilitado={marcandoTema} aoTema={(v) => void alternarTema(v)} clima={clima} aoClima={setClima} />
        </div>
      </header>

      {falhaCriar && (
        <p role="alert" className="flex items-center gap-2 rounded-lg bg-[var(--ds-surface)] px-3 py-1 text-sm" data-testid="falha-rascunho">
          <span className="min-w-0 flex-1">Sem conexão para salvar o rascunho.</span>
          <button type="button" onClick={() => void garantirId()} className="foco-claro min-h-11 rounded-lg px-3 font-semibold text-[var(--ds-destaque)] hover:bg-[var(--ds-surface-2)]">
            Tentar de novo
          </button>
        </p>
      )}
      {aviso && <p role="alert" className="rounded-lg bg-[var(--ds-surface)] px-3 py-2 text-sm">{aviso}</p>}

      {faixas.length > 0 && (
        <section aria-labelledby="titulo-faixas" className="flex flex-col gap-2" data-testid="zona-lista">
          <h2 id="titulo-faixas" className="flex items-baseline gap-2 text-lg font-bold">
            Faixas <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">{faixas.length}</span>
          </h2>
          <ListaEditavel faixas={faixas} novas={novas} linhas={linhas} setFaixas={setFaixas} mover={mover} salvarOrdem={salvarOrdem} remover={(f) => void remover(f)} curaDe={curaDe} abrirCuradoria={abrirCuradoria} />
        </section>
      )}

      <section aria-label="Buscar música para adicionar" className="flex flex-col gap-2">
        <label className="flex min-h-12 items-center gap-2 rounded-lg bg-[var(--ds-surface)] px-3 focus-within:ring-2 focus-within:ring-[var(--ds-destaque)]">
          <Search aria-hidden="true" className="size-5 shrink-0 text-[var(--ds-texto-2)]" />
          <span className="sr-only">Buscar música para adicionar</span>
          <input
            type="search"
            name="busca-faixas"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            autoComplete="off"
            placeholder="Buscar música para adicionar…"
            className="min-w-0 flex-1 bg-transparent py-3 text-[var(--ds-texto)] outline-none placeholder:text-[var(--ds-texto-2)]"
            data-testid="busca-inline"
          />
        </label>
        {resultados.length > 0 && (
          <ul aria-label="Resultados da busca" className="flex flex-col">
            {resultados.map((f) => (
              <li key={f.id} className="flex min-h-16 items-center gap-3">
                <BotaoPrevia f={f} tocando={previa?.id === f.id} aoTocar={alternarPrevia} className="size-12" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{f.title}</span>
                  <span className="truncate text-sm text-[var(--ds-texto-2)]">{f.artistName}</span>
                </span>
                <BotaoMais tem={naPlaylist.has(f.id)} titulo={f.title} aoTocar={(e) => void adicionar(f, origemDe(e))} />
              </li>
            ))}
          </ul>
        )}
        {busca.length >= 2 && resultados.length === 0 && <p className="text-sm text-[var(--ds-texto-2)]">Nada com “{busca}”.</p>}
      </section>

      {trilhos.map((t) => (
        <section key={t.id} aria-labelledby={`trilho-${t.id}`} className="flex flex-col gap-2">
          <h2 id={`trilho-${t.id}`} className="truncate text-lg font-bold">{t.titulo}</h2>
          <ul aria-label={t.titulo} className="trilho -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1" data-testid={`trilho-${t.id}`}>
            {t.faixas.map((f) => {
              const tem = naPlaylist.has(f.id);
              return (
                <li key={f.id} className="flex w-28 shrink-0 snap-start flex-col gap-1.5">
                  <div className="relative">
                    <BotaoPrevia f={f} tocando={previa?.id === f.id} aoTocar={alternarPrevia} className={`size-28 transition-opacity duration-[var(--ds-mov)] ${tem ? "opacity-45" : ""}`} />
                    <span className="absolute right-1 bottom-1">
                      <BotaoMais tem={tem} titulo={f.title} sobreCapa aoTocar={(e) => void adicionar(f, origemDe(e))} />
                    </span>
                  </div>
                  <span className="truncate text-sm font-medium">{f.title}</span>
                  <span className="-mt-1.5 truncate text-xs text-[var(--ds-texto-2)]">{f.artistName}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Rodapé fixo sem caixa: "Faltam N" até o mínimo; depois, Publicar em largura total. */}
      <div
        className={`sticky ${alturaRodape} z-20 -mx-4 flex min-h-16 flex-col justify-center gap-1 bg-gradient-to-t from-[var(--ds-bg)] from-60% to-transparent px-4 pt-4 pb-3 lg:bottom-0`}
        data-testid="rodape-editor"
      >
        {desfazer && (
          <div role="status" className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate text-[var(--ds-texto-2)]">“{desfazer.faixa.title}” saiu</span>
            <button type="button" onClick={() => void desfazerRemocao()} className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-semibold text-[var(--ds-destaque)] hover:bg-[var(--ds-surface)]" data-testid="desfazer">
              <Undo2 className="size-4" aria-hidden="true" /> Desfazer
            </button>
          </div>
        )}
        {publicada ? (
          id && (
            <Link href={`/playlist/${id}`} className={`${botao} w-full`} data-testid="concluir-edicao">
              Concluir
            </Link>
          )
        ) : progresso.pronta ? (
          <button type="button" disabled={pendente} onClick={aoPublicar} className={`${botao} ds-entrar w-full`} data-testid="publicar">
            {pendente ? "Publicando…" : "Publicar"}
          </button>
        ) : (
          <p className="text-center text-sm tabular-nums text-[var(--ds-texto-2)]" data-testid="progresso-publicar">
            {progresso.faltam === 1 ? "Falta 1 faixa para publicar" : `Faltam ${progresso.faltam} faixas para publicar`}
          </p>
        )}
      </div>

      <FimDaPrevia previa={previa} aoFim={fimDaPrevia} />

      <PainelInferior aberto={!!curando} aoFechar={() => setCurando(null)} titulo={curando ? curando.title : "Curadoria"}>
        {curando && (
          <div className="flex flex-col gap-4" data-testid="painel-curadoria">
            <div className="divide-y divide-tinta/10 rounded-xl bg-tinta/5">
              <Interruptor
                titulo="Destacar"
                apoio="Aparece em Em destaque, no topo da playlist."
                ligado={curaDe(curando.id).featured}
                aoMudar={(v) => void curar(curando.id, { featured: v })}
                testId="curadoria-destacar"
              />
              <Interruptor
                titulo="Ocultar"
                apoio="Só você continua vendo esta faixa aqui."
                ligado={curaDe(curando.id).hidden}
                aoMudar={(v) => void curar(curando.id, { hidden: v })}
                testId="curadoria-ocultar"
              />
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Sua nota</span>
              <textarea
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                maxLength={NOTA_MAX}
                rows={3}
                placeholder="Por que esta faixa está aqui?"
                className={`${campo} resize-none`}
                data-testid="curadoria-nota"
              />
              <span className="self-end text-xs tabular-nums text-[var(--ds-texto-2)]">{nota.length}/{NOTA_MAX}</span>
            </label>
            <button type="button" onClick={salvarNota} disabled={salvandoNota || nota.trim() === (curaDe(curando.id).note ?? "")} className={`${botao} disabled:opacity-50`} data-testid="curadoria-salvar-nota">
              {salvandoNota ? "Salvando…" : "Salvar nota"}
            </button>
            <button
              type="button"
              onClick={() => { const f = curando; setCurando(null); void remover(f); }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold text-[var(--ds-erro)] hover:bg-tinta/10"
              data-testid="curadoria-remover"
            >
              <Trash2 className="size-4" aria-hidden="true" /> Remover da playlist
            </button>
          </div>
        )}
      </PainelInferior>
    </div>
  );
}

/** Capa que toca a prévia de 15 s; enquanto toca, mostra o pause por cima. */
function BotaoPrevia({ f, tocando, aoTocar, className }: { f: FaixaEditor; tocando: boolean; aoTocar: (f: FaixaEditor) => void; className: string }) {
  return (
    <button
      type="button"
      data-origem
      onClick={() => aoTocar(f)}
      aria-label={tocando ? `Parar prévia de ${f.title}` : `Ouvir prévia de 15 s de ${f.title}`}
      aria-pressed={tocando}
      className="foco-claro relative block shrink-0 rounded-lg transition-opacity hover:opacity-90"
    >
      <Capa id={f.id} title={f.title} hasCover={f.hasCover} className={className} />
      {tocando && (
        <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/45 text-white">
          <Pause weight="fill" className="size-6" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}

/** "+" âmbar de 44 px; vira ✓ quando a faixa já está na lista (remover é pela própria lista). */
function BotaoMais({ tem, titulo, sobreCapa = false, aoTocar }: { tem: boolean; titulo: string; sobreCapa?: boolean; aoTocar: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      disabled={tem}
      onClick={aoTocar}
      aria-label={tem ? `${titulo} já está na playlist` : `Adicionar ${titulo}`}
      className={`foco-claro flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-[var(--ds-mov-rapido)] active:scale-90 ${
        tem
          ? "bg-[var(--ds-surface)] text-[var(--ds-texto-2)]"
          : sobreCapa
            ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.7)]"
            : "text-[var(--ds-destaque)] hover:bg-[var(--ds-surface)]"
      }`}
    >
      {tem ? <Check aria-hidden="true" weight="bold" className="size-5" /> : <Plus aria-hidden="true" weight="bold" className="size-5" />}
    </button>
  );
}

/**
 * Chips de clima (#473): escolha opcional, um toque; outro toque troca (tocar no escolhido limpa). O 1º chip é o Tema da
 * semana, destacado com ícone: escolhido, a playlist entra no hub do tema ao publicar (#386). O clima alimenta o "Agora combina com…".
 */
function ChipsClima({ tema, noTema, desabilitado, aoTema, clima, aoClima }: { tema: TemaAtual | null; noTema: boolean; desabilitado: boolean; aoTema: (v: boolean) => void; clima: ClimaId | null; aoClima: (c: ClimaId | null) => void }) {
  const base = "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors disabled:opacity-60";
  const on = "border-transparent bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]";
  const off = "border-[var(--ds-borda)] text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]";
  return (
    <div role="group" aria-label="Clima da playlist" data-testid="chips-clima" className="-mx-4 mt-2 flex max-w-[100vw] gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {tema && (
        <button
          type="button"
          aria-pressed={noTema}
          aria-label={`Tema da semana: ${tema.titulo}`}
          disabled={desabilitado}
          onClick={() => aoTema(!noTema)}
          data-testid="marcar-tema"
          className={`${base} ${noTema ? on : "border-[var(--ds-destaque)] text-[var(--ds-destaque)] hover:bg-[var(--ds-surface)]"}`}
        >
          <CalendarHeart className="size-4 shrink-0" aria-hidden="true" />
          <span className="max-w-[10rem] truncate">{tema.titulo}</span>
        </button>
      )}
      {CLIMAS.map((c) => (
        <button key={c.id} type="button" aria-pressed={clima === c.id} onClick={() => aoClima(clima === c.id ? null : c.id)} data-testid={`clima-${c.id}`} className={`${base} ${clima === c.id ? on : off}`}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Lista do editor: linhas completas (nº, capa, título, artista e duração) e só a alça discreta à direita. Arrastar pela
 * alça reordena (↑/↓ na alça pelo teclado); deslizar a linha para a esquerda remove (com Desfazer); segurar a linha
 * (ou clique direito) abre nota, destaque, ocultar e remover. Pelo teclado, o botão de opções aparece ao receber foco.
 */
function ListaEditavel({
  faixas,
  novas,
  linhas,
  setFaixas,
  mover,
  salvarOrdem,
  remover,
  curaDe,
  abrirCuradoria,
}: {
  faixas: FaixaEditor[];
  novas: Set<string>;
  linhas: React.RefObject<Map<string, HTMLElement>>;
  setFaixas: (f: FaixaEditor[]) => void;
  mover: (de: number, para: number) => void;
  salvarOrdem: (antes: FaixaEditor[], nova: FaixaEditor[]) => Promise<void>;
  remover: (f: FaixaEditor) => void;
  curaDe: (trackId: string) => Curadoria;
  abrirCuradoria: (f: FaixaEditor) => void;
}) {
  const arraste = useRef<{ id: string; y0: number; altura: number; inicial: FaixaEditor[]; atual: FaixaEditor[] } | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const deslize = useRef<{ id: string; x0: number; y0: number; horizontal: boolean | null } | null>(null);
  const segurar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dx, setDx] = useState<{ id: string; v: number } | null>(null);

  const pararSegurar = () => {
    if (segurar.current) clearTimeout(segurar.current);
    segurar.current = null;
  };
  useEffect(() => pararSegurar, []);

  function iniciarArraste(e: React.PointerEvent<HTMLButtonElement>, f: FaixaEditor) {
    const li = e.currentTarget.closest("li");
    e.currentTarget.setPointerCapture(e.pointerId);
    arraste.current = { id: f.id, y0: e.clientY, altura: li?.offsetHeight || 64, inicial: faixas, atual: faixas };
    setArrastando(f.id);
  }
  function moverArraste(e: React.PointerEvent<HTMLButtonElement>) {
    const a = arraste.current;
    if (!a) return;
    const de = a.atual.findIndex((x) => x.id === a.id);
    const para = destinoArraste(de, e.clientY - a.y0, a.altura, a.atual.length);
    if (para === de) return;
    const nova = reordenar(a.atual, de, para);
    a.atual = nova;
    a.y0 += (para - de) * a.altura;
    setFaixas(nova);
  }
  function soltarArraste() {
    const a = arraste.current;
    arraste.current = null;
    setArrastando(null);
    if (a) void salvarOrdem(a.inicial, a.atual);
  }

  function iniciarDeslize(e: React.PointerEvent<HTMLLIElement>, f: FaixaEditor) {
    if ((e.target as HTMLElement).closest("button")) return;
    deslize.current = { id: f.id, x0: e.clientX, y0: e.clientY, horizontal: null };
    pararSegurar();
    segurar.current = setTimeout(() => {
      segurar.current = null;
      deslize.current = null;
      setDx(null);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(10);
      abrirCuradoria(f);
    }, SEGURAR_MS);
  }
  function moverDeslize(e: React.PointerEvent<HTMLLIElement>) {
    const d = deslize.current;
    if (!d) return;
    const vx = e.clientX - d.x0;
    const vy = e.clientY - d.y0;
    if (d.horizontal === null && Math.abs(vx) + Math.abs(vy) > 8) {
      pararSegurar();
      d.horizontal = Math.abs(vx) > Math.abs(vy);
      if (d.horizontal) e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.horizontal) setDx({ id: d.id, v: Math.min(0, vx) });
  }
  function soltarDeslize(f: FaixaEditor) {
    pararSegurar();
    const d = deslize.current;
    deslize.current = null;
    const v = dx?.id === f.id ? dx.v : 0;
    setDx(null);
    if (d?.horizontal && deveRemoverAoDeslizar(v)) remover(f);
  }

  return (
    <ol aria-label="Faixas da playlist" className="-mx-2 flex flex-col">
      {faixas.map((f, i) => {
        const desloc = dx?.id === f.id ? dx.v : 0;
        const c = curaDe(f.id);
        const vaiRemover = deveRemoverAoDeslizar(desloc);
        return (
          <li
            key={f.id}
            ref={(el) => {
              if (el) linhas.current.set(f.id, el);
              else linhas.current.delete(f.id);
            }}
            onPointerDown={(e) => iniciarDeslize(e, f)}
            onPointerMove={moverDeslize}
            onPointerUp={() => soltarDeslize(f)}
            onPointerCancel={() => { pararSegurar(); deslize.current = null; setDx(null); }}
            onContextMenu={(e) => { e.preventDefault(); pararSegurar(); abrirCuradoria(f); }}
            style={{ touchAction: "pan-y", WebkitTouchCallout: "none" }}
            className={`relative scroll-mb-56 overflow-hidden rounded-lg select-none ${novas.has(f.id) ? "ds-entrar" : ""}`}
            data-testid="faixa-editor"
          >
            {desloc < 0 && (
              <span aria-hidden="true" className={`absolute inset-0 flex items-center justify-end gap-2 pr-4 text-sm font-semibold transition-colors ${vaiRemover ? "bg-[var(--ds-erro)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface-2)] text-[var(--ds-texto-2)]"}`}>
                <Trash2 className="size-4" aria-hidden="true" /> Remover
              </span>
            )}
            <div
              style={{ transform: desloc ? `translateX(${desloc}px)` : undefined }}
              className={`relative flex min-h-16 items-center gap-2 py-2 pl-1 ${desloc ? "bg-[var(--ds-bg)]" : "transition-transform duration-[var(--ds-mov)] ease-[var(--ds-ease)]"} ${arrastando === f.id ? "z-10 rounded-lg bg-[var(--ds-bg-2)] shadow-lg ring-1 ring-[var(--ds-borda)]" : ""}`}
            >
              <span className="w-5 shrink-0 text-center text-sm tabular-nums text-[var(--ds-texto-2)]">{i + 1}</span>
              <span data-capa className="block shrink-0">
                <Capa id={f.id} title={f.title} hasCover={f.hasCover} className={`size-11 ${c.hidden ? "opacity-40" : ""}`} />
              </span>
              <span className={`min-w-0 flex-1 ${c.hidden ? "opacity-60" : ""}`}>
                <span className="flex items-center gap-1.5">
                  {c.featured && <Star weight="fill" className="size-3.5 shrink-0 text-brand" aria-label="Em destaque" />}
                  {c.hidden && <EyeOff className="size-3.5 shrink-0 text-[var(--ds-texto-2)]" aria-label="Oculta para o público" />}
                  <span className="truncate font-medium" data-testid="titulo-faixa-editor">{f.title}</span>
                </span>
                <span className="flex gap-1.5 text-sm text-[var(--ds-texto-2)]">
                  <span className="min-w-0 truncate">{c.note ? <span className="italic">“{c.note}”</span> : f.artistName}</span>
                  {f.durationSec ? <span className="shrink-0 tabular-nums">· {formatDuracao(f.durationSec)}</span> : null}
                </span>
              </span>
              <button
                type="button"
                onClick={() => abrirCuradoria(f)}
                aria-label={`Opções de ${f.title}: nota, destacar, ocultar, remover`}
                className="sr-only grid size-11 shrink-0 place-items-center rounded-lg text-[var(--ds-texto-2)] focus-visible:not-sr-only focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
                data-testid="abrir-curadoria"
              >
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => iniciarArraste(e, f)}
                onPointerMove={moverArraste}
                onPointerUp={soltarArraste}
                onPointerCancel={soltarArraste}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); mover(i, i - 1); }
                  if (e.key === "ArrowDown" && i < faixas.length - 1) { e.preventDefault(); mover(i, i + 1); }
                }}
                aria-label={`Mover ${f.title} (posição ${i + 1} de ${faixas.length}; setas para cima e para baixo)`}
                className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-[var(--ds-texto-2)]/70 hover:bg-tinta/10 active:cursor-grabbing"
              >
                <GripVertical className="size-5" aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
