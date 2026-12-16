"use client";
/* eslint-disable @next/next/no-img-element -- imagens do bucket por URL assinada; sem otimizador (cota). */

import { HeartIcon as Heart, ChatCircleIcon as MessageCircle, DotsThreeIcon as MoreHorizontal, PaperPlaneTiltIcon as Send, SpeakerHighIcon as Volume2, SpeakerXIcon as VolumeX, XIcon as X } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CapaArte } from "@/components/capa";
import { Logo } from "@/components/logo";
import { PainelCompartilhar, PainelComentarios, PainelMenu } from "@/components/story-paineis";
import { marcarVistoLocal } from "@/components/stories-vistos";
import { usePlayer } from "@/components/player-provider";
import { camadaAudio } from "@/lib/player/camada-audio";
import { lerPreferencias, usePreferencias } from "@/lib/preferencias/cliente";
import { capaGerada } from "@/lib/radio/rules";
import { CLIP_SEGUNDOS, inicioDoTrecho, type GrupoStories } from "@/lib/stories/rules";
import { ehImagemDoEditor } from "@/lib/stories/editor";
import { anterior, classificarGesto, duracaoDoStory, proxima, tempoRelativo, trocarPerfil, zonaDoToque, type FaixaDoStory, type Posicao } from "@/lib/stories/viewer";
import { BotaoEntrar, useLoginContextual } from "@/components/login-contextual";
import { SeguirNoStory } from "@/components/seguir-no-story";
import { CamadaInterativa } from "@/components/story-interativo";
import { STORY_BOAS_VINDAS_ID } from "@/lib/radio/home";

type Painel = null | "compartilhar" | "comentarios" | "menu";

/**
 * Visualizador de stories em tela cheia (padrão Instagram): barras de progresso, avanço automático,
 * gestos (toque nos terços, segurar pausa, deslizar troca de perfil/fecha) e barra inferior fina.
 * Usa <dialog> modal: cobre o cabeçalho, o player e a navegação do app e prende o foco.
 */
export function VisualizadorStories({
  grupos,
  faixas,
  agora,
  inicio,
  onFechar,
  convite = false,
  seguidos = [],
}: {
  grupos: GrupoStories[];
  faixas: Record<string, FaixaDoStory>;
  agora: number;
  inicio: Posicao;
  onFechar: () => void;
  /** Link compartilhado: ao fim, em vez de só fechar, convida a entrar na radioOn. */
  convite?: boolean;
  /** Ids que a pessoa segue (botão Seguir do story de bio). */
  seguidos?: string[];
}) {
  const player = usePlayer();
  const audio = useRef<HTMLAudioElement | null>(null);
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [pos, setPos] = useState<Posicao>(inicio);
  const [fim, setFim] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const [painel, setPainel] = useState<Painel>(null);
  const [foco, setFoco] = useState(false);
  // Configurações: sem "Som nos stories" ou com economia de dados, o story abre sem som (a pessoa ainda pode ligar).
  const prefs = usePreferencias();
  const [mudoEscolhido, setMudoEscolhido] = useState<boolean | null>(null);
  const mudo = mudoEscolhido ?? (!prefs.somStories || prefs.economia);
  const setMudo = (f: (m: boolean) => boolean) => setMudoEscolhido(f(mudo));
  const [curtiu, setCurtiu] = useState(false);
  const [dono, setDono] = useState(false);
  const [apagados, setApagados] = useState<ReadonlySet<string>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [imagemFalhou, setImagemFalhou] = useState(false);
  // Story feito no editor (#249): imagem 1080 × 1920 com o texto já desenhado, mostrada em tela cheia.
  const [telaCheia, setTelaCheia] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const [loginPara, setLoginPara] = useState(false);
  const { pedirLogin } = useLoginContextual();

  const grupo = grupos[pos.g];
  const story = grupo?.stories[pos.i];
  const faixa = story?.trackId ? (faixas[story.trackId] ?? null) : null;
  const duracao = story ? duracaoDoStory(story, faixa?.durationSec ?? null) : 5000;
  const pausado = segurando || painel !== null || foco || fim;

  const posRef = useRef(pos);
  const mudoRef = useRef(mudo);
  const pausadoRef = useRef(pausado);

  const fechar = useCallback(() => {
    dialogo.current?.close();
    onFechar();
  }, [onFechar]);

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  const avancar = useCallback(() => {
    const p = proxima(grupos, posRef.current);
    if (p) setPos(p);
    else if (convite) setFim(true);
    else fechar();
  }, [grupos, convite, fechar]);
  // "Conhecer artista": a música segue no mini player, da posição atual, e o perfil abre sem corte.
  const conhecerArtista = useCallback(() => {
    const el = audio.current;
    const f = faixa;
    const desde = el && el.currentTime > 0 ? el.currentTime : 0;
    el?.pause();
    if (f && grupo) {
      const t = { id: f.id, title: f.title, artistId: grupo.authorId, artistName: f.artistName, durationSec: f.durationSec, hasCover: !!f.hasCover, createdAt: "", composer: null, performers: null, album: null, label: null, genre: null, mood: null, albumId: null, trackNo: null, plays: 0, likes: 0, note: null, playlister: null };
      player.tocar(t, [t], false, desde);
    }
    dialogo.current?.close();
    onFechar();
    if (grupo) router.push(`/perfil/${grupo.authorId}`);
  }, [faixa, grupo, player, onFechar, router]);
  const voltar = useCallback(() => setPos(anterior(grupos, posRef.current)), [grupos]);
  const avancarRef = useRef(avancar);
  useEffect(() => {
    posRef.current = pos;
    mudoRef.current = mudo;
    pausadoRef.current = pausado;
    avancarRef.current = avancar;
  });

  // Ao mudar de story: registra visto (local e servidor), carrega estado da curtida e zera estados locais.
  const idStory = story?.id;
  // Id das interações no servidor: no story de bio, o uuid da linha (sem linha, nenhum).
  const idApi = story ? (story.bio ? (story.bio.ref ?? null) : story.id) : null;
  useEffect(() => {
    if (!idStory) return;
    /* eslint-disable react-hooks/set-state-in-effect -- reinicia o estado ao trocar de story */
    setImagemFalhou(false);
    setCurtiu(false);
    setDono(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    marcarVistoLocal(idStory);
    // Boas-vindas e bio sem linha no banco: sem visualização nem curtida no servidor.
    if (idApi && idApi !== STORY_BOAS_VINDAS_ID) {
      void fetch(`/api/stories/${idApi}/visualizar`, { method: "POST" }).catch(() => {});
      void fetch(`/api/stories/${idApi}/curtir`).then((r) => r.json()).then((j: { curtiu?: boolean }) => setCurtiu(!!j.curtiu)).catch(() => {});
    }
  }, [idStory, idApi]);

  // Temporizador: pausa e retoma com o tempo restante.
  const restante = useRef(duracao);
  const ultimoId = useRef<string | null>(null);
  const inicioTs = useRef(0);
  useEffect(() => {
    if (!idStory || pausado) return;
    if (ultimoId.current !== idStory) {
      ultimoId.current = idStory;
      restante.current = duracao;
    }
    inicioTs.current = Date.now();
    const t = setTimeout(() => avancarRef.current(), Math.max(0, restante.current));
    return () => {
      clearTimeout(t);
      restante.current -= Date.now() - inicioTs.current;
    };
  }, [idStory, pausado, duracao]);

  // Áudio do trecho: um <audio> reaproveitado, registrado na camada única de áudio (#404: pausa o Player On ao
  // tocar e o devolve ao fechar); URLs assinadas guardadas (uma por faixa; sem HEAD/LIST).
  const liberarPrevia = useRef<(() => void) | null>(null);
  const novaPrevia = () => {
    const el = new Audio();
    liberarPrevia.current = camadaAudio.registrarPrevia(el);
    return el;
  };
  const urls = useRef(new Map<string, string>());
  const urlDe = useCallback(async (id: string) => {
    const guardada = urls.current.get(id);
    if (guardada) return guardada;
    const r = await fetch(`/api/tracks/${id}/play`);
    if (!r.ok) throw new Error("play");
    const { url } = (await r.json()) as { url: string };
    urls.current.set(id, url);
    return url;
  }, []);
  const faixaId = faixa?.id ?? null;
  const comeco = story ? inicioDoTrecho(story.clipStart, faixa?.durationSec ?? null) : 0;
  // Economia de dados: com o story sem som, o áudio nem é baixado; baixa quando a pessoa liga o som.
  const carregado = useRef<string | null>(null);
  useEffect(() => {
    const chave = `${idStory}:${faixaId}`;
    if (carregado.current === chave) return;
    const el = audio.current ?? (audio.current = novaPrevia());
    el.pause();
    carregado.current = null;
    if (!faixaId) return;
    if (mudoRef.current && lerPreferencias().economia) return;
    carregado.current = chave;
    urlDe(faixaId)
      .then((url) => {
        if (carregado.current !== chave) return;
        el.src = url;
        el.preload = "auto";
        el.currentTime = comeco;
        el.muted = mudoRef.current;
        el.ontimeupdate = () => {
          if (el.currentTime >= comeco + CLIP_SEGUNDOS) el.pause();
        };
        if (!pausadoRef.current) void el.play().catch(() => {});
      })
      .catch(() => {
        if (carregado.current === chave) carregado.current = null;
      });
  }, [idStory, faixaId, comeco, urlDe, mudo]);
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    el.muted = mudo;
    if (pausado) el.pause();
    else if (faixaId && el.src && el.currentTime < comeco + CLIP_SEGUNDOS) void el.play().catch(() => {});
  }, [pausado, mudo, faixaId, comeco]);
  useEffect(
    () => () => {
      // Libera a prévia (#404): pausa, impede tocar solta se a URL chegar depois e devolve o Player On.
      liberarPrevia.current?.();
      liberarPrevia.current = null;
      carregado.current = null;
      audio.current = null;
    },
    [],
  );

  // Pré-carrega capa/imagem e áudio do próximo story.
  const prox = proxima(grupos, pos);
  const proximoStory = prox ? grupos[prox.g].stories[prox.i] : null;
  useEffect(() => {
    if (!proximoStory || prefs.economia) return;
    if (proximoStory.hasImage) new Image().src = `/api/stories/${proximoStory.id}/imagem`;
    const f = proximoStory.trackId ? faixas[proximoStory.trackId] : null;
    if (f) {
      if (f.hasCover) new Image().src = `/api/tracks/${f.id}/capa`;
      void urlDe(f.id).catch(() => {});
    }
  }, [proximoStory, faixas, urlDe, prefs.economia]);

  // Gestos no palco.
  const toque = useRef<{ x: number; y: number; t: number; w: number; x0: number; hold: ReturnType<typeof setTimeout> } | null>(null);
  function aoPressionar(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    toque.current = { x: e.clientX, y: e.clientY, t: Date.now(), w: r.width, x0: r.left, hold: setTimeout(() => setSegurando(true), 220) };
  }
  function aoSoltar(e: React.PointerEvent<HTMLDivElement>) {
    const t = toque.current;
    toque.current = null;
    if (!t) return;
    clearTimeout(t.hold);
    setSegurando(false);
    const g = classificarGesto({ dx: e.clientX - t.x, dy: e.clientY - t.y, ms: Date.now() - t.t });
    if (g === "toque") {
      const z = zonaDoToque(e.clientX - t.x0, t.w);
      if (z === "direita") avancar();
      else if (z === "esquerda") voltar();
    } else if (g === "baixo") fechar();
    else if (g === "horizontal") {
      const d = e.clientX - t.x < 0 ? 1 : -1;
      const p = trocarPerfil(grupos, posRef.current, d);
      if (p) setPos(p);
      else if (d === 1) fechar();
    }
  }
  function aoCancelar() {
    if (toque.current) clearTimeout(toque.current.hold);
    toque.current = null;
    setSegurando(false);
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === "ArrowRight") avancar();
    else if (e.key === "ArrowLeft") voltar();
    else if (e.key === " " && e.target === e.currentTarget) {
      e.preventDefault();
      setSegurando((s) => !s);
    }
  }

  async function curtir() {
    if (!story) return;
    const novo = !curtiu;
    setCurtiu(novo);
    try {
      const r = await fetch(`/api/stories/${idApi}/curtir`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ curtir: novo }) });
      if (!r.ok) setCurtiu(!novo);
    } catch {
      setCurtiu(!novo);
    }
  }
  async function enviarRapido(e: React.FormEvent) {
    e.preventDefault();
    if (!story || !texto.trim()) return;
    try {
      const r = await fetch(`/api/stories/${idApi}/comentarios`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "texto", body: texto }) });
      if (r.status === 401) {
        setLoginPara(true);
        pedirLogin("Entre para comentar e reagir aos stories.", `/story/${idApi}`);
      }
      else if (!r.ok) setAviso(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Não foi possível comentar agora.");
      else {
        setTexto("");
        setLoginPara(false);
        setAviso("Comentário publicado.");
      }
    } catch {
      setAviso("Sem conexão. Tente de novo.");
    }
  }

  const fundo = useMemo(() => capaGerada(grupo?.authorName ?? "radioOn").fundo, [grupo?.authorName]);
  if (!grupo || !story) return null;
  const apagado = apagados.has(story.id);
  const bio = story.bio ?? null;
  // Interações (barra, menu, painéis) valem para todo story com linha no banco, inclusive o de bio (#248).
  const interage = !bio || !!bio.ref;
  const storyApi = bio?.ref ? { ...story, id: bio.ref } : story;
  const nomeGrupo = `Stories de ${grupo.authorName}`;
  const botaoTopo = "flex size-11 items-center justify-center rounded-full bg-night-900/40 hover:bg-night-900/60";

  return (
    <dialog
      ref={dialogo}
      aria-label={nomeGrupo}
      onClose={onFechar}
      onKeyDown={aoTeclar}
      className="tema-escuro fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-night-900 p-0 text-white backdrop:bg-night-900"
    >
      <div className="relative mx-auto h-full w-full max-w-md overflow-hidden bg-night-900" data-testid="story-palco">
        {/* Fundo: capa desfocada da faixa, ou o gradiente do perfil. */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: fundo }}>
          {story?.bio ? (
            <img src={story.bio.foto} alt="" referrerPolicy="no-referrer" className="size-full scale-125 object-cover blur-2xl" />
          ) : faixa &&
            (faixa.hasCover ? (
              <img src={`/api/tracks/${faixa.id}/capa`} alt="" className="size-full scale-125 object-cover blur-2xl" />
            ) : (
              <CapaArte title={faixa.title} className="size-full scale-125 blur-2xl" />
            ))}
          <div className="absolute inset-0 bg-night-900/45" />
        </div>

        {story && telaCheia === story.id && !apagado && (
          <div className="pointer-events-none absolute inset-0" data-testid="story-tela-cheia">
            <img src={`/api/stories/${story.id}/imagem`} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-125 object-cover blur-2xl" />
            <img src={`/api/stories/${story.id}/imagem`} alt={story.body ?? "Story"} className="absolute inset-0 size-full object-contain" />
          </div>
        )}

        {/* Camada de gestos (abaixo dos controles). */}
        <div
          data-testid="story-gestos"
          className="absolute inset-0 touch-none select-none"
          onPointerDown={aoPressionar}
          onPointerUp={aoSoltar}
          onPointerCancel={aoCancelar}
        />

        {/* Enquete ou contagem (#387): por cima da imagem, na posição do editor; só ela recebe toques. */}
        {story.interativo && !apagado && !bio && <CamadaInterativa key={story.id} storyId={story.id} interativo={story.interativo} />}

        {/* Conteúdo (não captura toques; só o cartão da faixa). */}
        <div className="pointer-events-none absolute inset-x-0 top-24 bottom-24 flex flex-col items-center justify-center gap-5 px-6">
          {apagado ? (
            <p className="text-lg font-semibold">Story apagado.</p>
          ) : bio ? (
            <div data-testid="story-bio" className="flex w-full flex-col items-center gap-4 text-center">
              <img src={bio.foto} alt={story.playlist ? `Capa da playlist ${story.playlist.titulo}` : `Foto de ${grupo.authorName}`} width={160} height={160} referrerPolicy="no-referrer" className={`size-40 object-cover shadow-[0_12px_32px_rgba(0,0,0,0.45)] ring-4 ring-white/15 ${story.playlist ? "rounded-2xl" : "rounded-full"}`} />
              <div className="flex flex-col items-center gap-1">
                <h2 className="text-3xl font-bold text-balance drop-shadow">{story.playlist ? story.playlist.titulo : grupo.authorName}</h2>
                {story.playlist && <p className="text-sm text-white/85">Nova playlist de {grupo.authorName} · {story.playlist.faixas} faixas</p>}
                {bio.genero && !story.playlist && <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{bio.genero}</span>}
              </div>
              {story.body && <p data-testid="story-texto" className="text-lg font-semibold text-pretty drop-shadow">{story.body}</p>}
              <div className="pointer-events-auto flex w-full flex-col gap-2">
                {faixa && (
                  <div className="flex w-full items-center gap-3 rounded-2xl bg-night-900/70 p-3 text-left backdrop-blur" data-testid="story-faixa">
                    <div className="size-12 shrink-0 overflow-hidden rounded-lg">
                      {faixa.hasCover ? <img src={`/api/tracks/${faixa.id}/capa`} alt="" className="size-full object-cover" /> : <CapaArte title={faixa.title} className="size-full" />}
                    </div>
                    <p className="min-w-0 flex-1 truncate font-bold">{faixa.title}</p>
                    <button
                      type="button"
                      onClick={conhecerArtista}
                      className="flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-br from-brand to-brand-2 px-5 text-sm font-bold text-night-900"
                    >
                      Conhecer artista
                    </button>
                  </div>
                )}
                {story.playlist ? (
                  <Link
                    href={`/playlist/${story.playlist.id}`}
                    data-testid="story-ouvir-playlist"
                    className="flex min-h-11 w-full items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 px-5 text-sm font-bold text-night-900"
                  >
                    Ouvir
                  </Link>
                ) : (
                  <div className="flex justify-center">
                    <SeguirNoStory key={grupo.authorId} id={grupo.authorId} seguindo={seguidos.includes(grupo.authorId)} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {story.hasImage && !imagemFalhou && telaCheia !== story.id && (
                <img
                  key={story.id}
                  src={`/api/stories/${story.id}/imagem`}
                  alt=""
                  onError={() => setImagemFalhou(true)}
                  onLoad={(e) => ehImagemDoEditor(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight) && setTelaCheia(story.id)}
                  className="max-h-[55%] w-full rounded-2xl object-cover shadow-xl"
                />
              )}
              {story.body && telaCheia !== story.id && <p data-testid="story-texto" className="max-h-[50%] overflow-hidden text-center text-2xl font-bold whitespace-pre-line text-pretty drop-shadow">{story.body}</p>}
              {faixa && (
                <div className="pointer-events-auto flex w-full items-center gap-3 rounded-2xl bg-night-900/70 p-3 backdrop-blur" data-testid="story-faixa">
                  <div className="size-14 shrink-0 overflow-hidden rounded-lg">
                    {faixa.hasCover ? <img src={`/api/tracks/${faixa.id}/capa`} alt="" className="size-full object-cover" /> : <CapaArte title={faixa.title} className="size-full" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{faixa.title}</p>
                    <p className="truncate text-sm text-white/80">{faixa.artistName}</p>
                  </div>
                  <Link
                    href={`/faixa/${faixa.id}`}
                    onClick={() => audio.current?.pause()}
                    className="flex min-h-11 shrink-0 items-center rounded-full bg-gradient-to-br from-brand to-brand-2 px-4 text-sm font-bold text-night-900"
                  >
                    Ouvir a faixa
                  </Link>
                </div>
              )}
              {!story.body && !story.hasImage && !faixa && <p className="text-lg text-white/80">Story sem conteúdo.</p>}
            </>
          )}
        </div>

        {/* Topo: progresso e cabeçalho. */}
        <div className="absolute inset-x-0 top-0 z-10 flex flex-col gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div aria-hidden="true" data-testid="story-barras" className="flex gap-1">
            {grupo.stories.map((s, k) => (
              <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                {k < pos.i && <span className="block size-full bg-white" />}
                {k === pos.i && (
                  <span
                    key={`${s.id}-${fim}`}
                    className="story-barra-ativa block size-full origin-left bg-white"
                    style={{ animation: `story-barra ${duracao}ms linear forwards`, animationPlayState: pausado ? "paused" : "running" }}
                  />
                )}
              </span>
            ))}
          </div>
          <header className="flex items-center gap-2">
            {bio ? (
              <img src={bio.foto} alt="" width={36} height={36} referrerPolicy="no-referrer" className="size-9 shrink-0 rounded-full object-cover" />
            ) : (
              <span aria-hidden="true" style={grupo.isPlatform ? undefined : { background: fundo }} className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${grupo.isPlatform ? "bg-night-800" : ""}`}>
                {grupo.isPlatform ? <Logo className="h-6 w-auto" alt="" /> : grupo.authorName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="flex min-w-0 flex-1 items-baseline gap-2">
              <Link href={`/perfil/${grupo.authorId}`} className="truncate text-sm font-bold underline-offset-2 hover:underline">{grupo.authorName}</Link>
              <span className="shrink-0 text-xs text-white/80">{bio ? "Bio" : tempoRelativo(story.createdAt, agora)}</span>
            </div>
            {faixa && (
              <button type="button" onClick={() => setMudo((m) => !m)} aria-label={mudo ? "Ativar som" : "Silenciar"} aria-pressed={mudo} className={botaoTopo}>
                {mudo ? <VolumeX className="size-5" aria-hidden="true" /> : <Volume2 className="size-5" aria-hidden="true" />}
              </button>
            )}
            {interage && (
              <button type="button" onClick={() => setPainel("menu")} aria-label="Mais opções" aria-haspopup="dialog" className={botaoTopo}>
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={fechar} aria-label="Fechar stories" className={botaoTopo}>
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
        </div>

        {/* Controles só para teclado e leitor de tela (as setas visíveis foram removidas). */}
        <button type="button" onClick={voltar} className="sr-only">Story anterior</button>
        <button type="button" onClick={avancar} className="sr-only">Próximo story</button>
        <p aria-live="polite" className="sr-only">{`Story ${pos.i + 1} de ${grupo.stories.length}`}</p>

        {/* Barra inferior fina: comentar, curtir, compartilhar (o story de bio também, mantendo Ouvir e Seguir). */}
        {interage && <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {loginPara && (
            <p role="status" className="rounded-lg bg-night-900/80 px-3 py-2 text-sm text-brand-2">
              Entre com uma conta para comentar. <BotaoEntrar motivo="Entre para comentar e reagir aos stories." destino={`/story/${storyApi.id}`} />
            </p>
          )}
          {aviso && !loginPara && <p role="status" className="rounded-lg bg-night-900/80 px-3 py-2 text-sm">{aviso}</p>}
          <div className="flex items-center gap-1">
            <form onSubmit={(e) => void enviarRapido(e)} className="flex min-w-0 flex-1 items-center gap-1">
              <input
                value={texto}
                onChange={(e) => { setTexto(e.target.value.slice(0, 140)); setAviso(null); }}
                onFocus={() => setFoco(true)}
                onBlur={() => setFoco(false)}
                maxLength={140}
                aria-label="Comentar"
                placeholder="Comentar…"
                className="min-h-11 min-w-0 flex-1 rounded-full border border-white/50 bg-night-900/40 px-4 text-sm placeholder:text-white/80"
              />
              {texto.trim() && (
                <button type="submit" aria-label="Enviar comentário" className={botaoTopo}><Send className="size-5" aria-hidden="true" /></button>
              )}
            </form>
            <button type="button" onClick={() => setPainel("comentarios")} aria-label="Ver comentários e reações" className={botaoTopo}>
              <MessageCircle className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => void curtir()} aria-label={curtiu ? "Descurtir" : "Curtir"} aria-pressed={curtiu} className={botaoTopo}>
              <Heart className={`size-5 ${curtiu ? "text-brand" : ""}`} weight={curtiu ? "fill" : "regular"} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPainel("compartilhar")} aria-label="Compartilhar" aria-haspopup="dialog" className={botaoTopo}>
              <Send className="size-5 -rotate-12" aria-hidden="true" />
            </button>
          </div>
        </div>}

        {painel === "compartilhar" && <PainelCompartilhar story={storyApi} onFechar={() => setPainel(null)} />}
        {painel === "comentarios" && <PainelComentarios story={storyApi} dono={dono} onFechar={() => setPainel(null)} onMudou={() => {}} />}
        {painel === "menu" && (
          <PainelMenu
            story={storyApi}
            onFechar={() => setPainel(null)}
            onDono={setDono}
            onApagado={() => {
              setApagados((s) => new Set(s).add(story.id));
              setPainel(null);
            }}
          />
        )}

        {fim && (
          <div role="region" aria-label="Convite" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-night-900/90 px-8 text-center">
            <Logo className="h-16 w-auto" alt="radioOn" />
            <p className="text-lg font-bold text-pretty">Música independente, sem cadastro para ouvir.</p>
            <Link href="/" className="flex min-h-12 items-center rounded-full bg-gradient-to-br from-brand to-brand-2 px-6 font-bold text-night-900">Entrar na radioOn</Link>
            <button type="button" onClick={fechar} className="min-h-11 text-sm text-white/80 underline underline-offset-2">Fechar</button>
          </div>
        )}
      </div>
    </dialog>
  );
}
