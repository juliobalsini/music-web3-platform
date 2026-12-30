"use client";
/* eslint-disable @next/next/no-img-element -- fotos e capas vêm do bucket por URL da rota; sem otimizador (cota). */

import {
  BookmarkSimpleIcon as Bookmark,
  HeartIcon as Coracao,
  MapPinIcon as Pino,
  MusicNoteSimpleIcon as Nota,
  PlayIcon as Play,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { alternarSalvar } from "@/app/playlist/actions";
import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoSeguir } from "@/components/botao-seguir";
import { Capa, CapaArte } from "@/components/capa";
import { CapaPlaylist } from "@/components/capa-playlist";
import { useLoginContextual } from "@/components/login-contextual";
import { usePlayer, useTempo } from "@/components/player-provider";
import type { FaixaListada } from "@/lib/radio/rules";
import { CLIP_SEGUNDOS } from "@/lib/stories/rules";
import { DURACAO_TEXTO_MS, tempoRelativo } from "@/lib/stories/viewer";
import type { ItemVibe } from "@/lib/vibes/mistura";

/** Ações da lateral (#497/#506): ícone de 28 px com sombra, sem disco; área de toque de 44 px. */
const lateral = "foco-claro flex size-11 items-center justify-center rounded-full text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] transition-colors hover:text-white";
const pilula = "foco-claro inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-colors";
const pilulaCheia = `${pilula} bg-brand text-sobre-destaque hover:bg-brand-2`;
const pilulaVazia = `${pilula} bg-white/15 text-white hover:bg-white/25`;
/** Sombra da capa central: deslocada para baixo e suave (profundidade, sem halo). */
const sombraCapa = "shadow-[0_18px_40px_-14px_rgba(0,0,0,0.7)]";

/** Barra de 2 px do card ativo (só ele assina o relógio do player). */
function Progresso() {
  const { atual, duracao } = useTempo();
  const pct = duracao > 0 ? Math.min(100, (atual / duracao) * 100) : 0;
  return (
    <span aria-hidden="true" data-testid="vibes-progresso" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25">
      <span className="block h-full bg-brand" style={{ width: `${pct}%` }} />
    </span>
  );
}

/** Fundo do card: as cores da capa desfocadas (foto ou o gradiente da arte gerada), nunca a arte esticada. */
function Fundo({ faixa, perto }: { faixa: FaixaListada; perto: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {faixa.hasCover ? (
        <Capa id={faixa.id} title={faixa.title} hasCover className="absolute inset-0 size-full scale-125 !rounded-none opacity-70 blur-2xl" prioridade={perto} />
      ) : (
        <CapaArte title={faixa.title} partes="fundo" cobrir className="absolute inset-0 size-full opacity-80" />
      )}
      <div className="absolute inset-0 bg-black/25" />
    </div>
  );
}

/** Etiqueta discreta no topo à esquerda ("Novidade", "Pra você", "Artista para conhecer", "Playlist"). */
function Etiqueta({ children }: { children: ReactNode }) {
  return (
    <span data-testid="vibes-etiqueta" className="absolute top-[calc(env(safe-area-inset-top)+12px)] left-4 z-10 rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-white/90">
      {children}
    </span>
  );
}

/** Gradiente escuro só na base, para o texto ler sobre qualquer fundo. */
const Base = () => <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />;

/** Toca/pausa a faixa do card ao tocar no fundo; mostra o ▶ quando o card está pausado. */
function AlternarFundo({ faixa, tocar }: { faixa: FaixaListada; tocar: () => void }) {
  const p = usePlayer();
  const ativo = p.atual?.id === faixa.id;
  const tocando = ativo && p.estado === "tocando";
  return (
    <button
      type="button"
      onClick={() => (ativo ? p.alternar() : tocar())}
      aria-label={tocando ? `Pausar ${faixa.title}` : `Tocar ${faixa.title}`}
      className="foco-claro absolute inset-0 flex items-center justify-center"
    >
      {ativo && !tocando && (
        <span className="z-10 flex size-14 items-center justify-center rounded-full bg-black/50">
          <Play className="size-7" weight="fill" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}

/** Esqueleto comum: um card por tela, com encaixe, que avisa o feed quando entra (≥ 60 % visível). */
function Moldura({ item, rotulo, aoEntrar, children }: { item: ItemVibe; rotulo: string; aoEntrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const entrar = useRef(aoEntrar);
  useEffect(() => {
    entrar.current = aoEntrar;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && entrar.current(), { threshold: 0.6 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return (
    <article
      ref={ref}
      data-testid="vibes-card"
      data-tipo={item.tipo}
      aria-label={rotulo}
      className="relative flex h-full w-full shrink-0 snap-start snap-always flex-col overflow-hidden bg-black text-white"
    >
      {children}
    </article>
  );
}

/** Toca a faixa quando o card fica ativo (camada única de áudio: o player decide). */
function useTocarAoAtivar(ativo: boolean, faixa: FaixaListada | null, fila: FaixaListada[], inicio = 0) {
  const p = usePlayer();
  const tocar = useRef(p.tocar);
  useEffect(() => {
    tocar.current = p.tocar;
  });
  useEffect(() => {
    if (ativo && faixa) tocar.current(faixa, fila, false, inicio || undefined);
    // Só ao ativar ou ao trocar a faixa (segmento de story); a fila acompanha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, faixa?.id, inicio]);
}

type Props<T extends ItemVibe["tipo"]> = { item: Extract<ItemVibe, { tipo: T }>; ativo: boolean; perto: boolean; seguindo: boolean; aoEntrar: () => void };

function CardMusica({ item, ativo, perto, seguindo, aoEntrar, fila }: Props<"musica"> & { fila: FaixaListada[] }) {
  const p = usePlayer();
  const { pedirLogin } = useLoginContextual();
  const f = item.faixa;
  useTocarAoAtivar(ativo, f, fila);
  const curtida = p.reacoes.like.has(f.id);
  const salva = p.reacoes.save.has(f.id);
  async function reagir(tipo: "like" | "save") {
    if ((await p.reagir(tipo, f.id)) === "login") pedirLogin(tipo === "like" ? "Entre para curtir músicas." : "Entre para salvar músicas.");
  }
  return (
    <Moldura item={item} rotulo={`${f.title}, ${f.artistName}`} aoEntrar={aoEntrar}>
      <Fundo faixa={f} perto={perto} />
      <Base />
      <AlternarFundo faixa={f} tocar={() => p.tocar(f, fila, false)} />
      <Etiqueta>{item.etiqueta}</Etiqueta>
      <div className="pointer-events-none relative flex flex-1 items-center justify-center px-4 pt-12">
        <Capa id={f.id} title={f.title} hasCover={f.hasCover} className={`aspect-square w-[72%] max-w-80 !rounded-xl ${sombraCapa}`} prioridade={perto} />
      </div>
      <div className="pointer-events-none relative flex items-end justify-between gap-2 px-4 pb-3">
        <div className="pointer-events-auto flex min-w-0 flex-col">
          <Link href={`/faixa/${f.id}`} translate="no" className="foco-claro block truncate text-lg leading-6 font-semibold drop-shadow">
            {f.title}
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <Link href={`/perfil/${f.artistId}`} translate="no" className="foco-claro inline-flex min-h-11 min-w-0 items-center truncate text-sm font-medium text-white/85 underline-offset-2 hover:underline">
              {f.artistName}
            </Link>
            <div className="shrink-0">
              <BotaoSeguir id={f.artistId} seguindo={seguindo} compacto />
            </div>
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-1 pb-0.5">
          <button type="button" aria-pressed={curtida} aria-label={curtida ? "Descurtir" : "Curtir"} onClick={() => void reagir("like")} className={`${lateral} ${curtida ? "!text-brand" : ""}`}>
            <Coracao className="size-7" weight={curtida ? "fill" : "regular"} aria-hidden="true" />
          </button>
          <button type="button" aria-pressed={salva} aria-label={salva ? "Tirar dos salvos" : "Salvar"} onClick={() => void reagir("save")} className={`${lateral} ${salva ? "!text-brand" : ""}`}>
            <Bookmark className="size-7" weight={salva ? "fill" : "regular"} aria-hidden="true" />
          </button>
          <BotaoCompartilhar caminho={`/faixa/${f.id}`} texto={`${f.title} · ${f.artistName}`} escuro discreto icone="size-7 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
        </div>
      </div>
      {ativo && p.atual?.id === f.id && <Progresso />}
    </Moldura>
  );
}

function Avatar({ foto, nome, className }: { foto: string | null; nome: string; className: string }) {
  if (foto) return <img src={foto} alt="" width={256} height={256} decoding="async" className={`${className} shrink-0 rounded-full bg-white/10 object-cover`} />;
  return <CapaArte title={nome} redonda className={className} />;
}

function CardStory({ item, ativo, perto, aoEntrar, agora }: Props<"story"> & { agora: number }) {
  const [idx, setIdx] = useState(0);
  const total = item.segmentos.length;
  const s = item.segmentos[Math.min(idx, total - 1)];
  useTocarAoAtivar(ativo, s.faixa, s.faixa ? [s.faixa] : [], s.inicio);
  const duracao = s.faixa ? CLIP_SEGUNDOS * 1000 : DURACAO_TEXTO_MS;
  const avancar = () => setIdx((i) => Math.min(total - 1, i + 1));
  return (
    <Moldura item={item} rotulo={`Story de ${item.autorNome}`} aoEntrar={aoEntrar}>
      {s.hasImage ? (
        <img key={s.id} src={`/api/stories/${s.id}/imagem`} alt="" width={1080} height={1920} decoding="async" loading={perto ? undefined : "lazy"} className="absolute inset-0 size-full object-cover" />
      ) : s.faixa ? (
        <Fundo faixa={s.faixa} perto={perto} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-night-800 to-night-900" />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/50 to-transparent" />
      <Base />
      {/* Tocar avança o segmento (no último, fica). */}
      <button type="button" onClick={avancar} aria-label={idx < total - 1 ? "Próximo story" : `Story ${idx + 1} de ${total}`} className="foco-claro absolute inset-0" />
      <div className="pointer-events-none relative z-10 flex flex-col gap-2 px-4 pt-[calc(env(safe-area-inset-top)+10px)]">
        <div aria-hidden="true" data-testid="vibes-story-barras" className="flex gap-1">
          {item.segmentos.map((seg, i) => (
            <span key={seg.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
              {i < idx && <span className="block size-full bg-white" />}
              {i === idx && ativo && (
                <span
                  key={`${seg.id}-${idx}`}
                  className="story-barra-ativa block size-full origin-left bg-white"
                  style={{ animation: `story-barra ${duracao}ms linear forwards` }}
                  onAnimationEnd={avancar}
                />
              )}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Avatar foto={item.foto} nome={item.autorNome} className="size-8" />
          <span translate="no" className="truncate text-sm font-semibold drop-shadow">{item.autorNome}</span>
          <span data-testid="vibes-etiqueta" className="shrink-0 text-xs font-medium text-white/80 drop-shadow">
            Story · {tempoRelativo(s.createdAt, agora)}
          </span>
        </div>
      </div>
      <div className="pointer-events-none relative flex flex-1 items-center justify-center px-6">
        {s.body && <p className="line-clamp-6 text-center text-xl leading-snug font-semibold text-balance whitespace-pre-line drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]">{s.body}</p>}
      </div>
      <div className="pointer-events-none relative flex items-end justify-between gap-3 px-4 pb-4">
        {s.faixa ? (
          <p className="flex min-w-0 items-center gap-1.5 text-sm text-white/85">
            <Nota className="size-4 shrink-0" aria-hidden="true" />
            <span translate="no" className="truncate">{s.faixa.title} · {s.faixa.artistName}</span>
          </p>
        ) : (
          <span />
        )}
        {!item.plataforma && (
          <Link href={`/perfil/${item.autorId}`} className={`pointer-events-auto shrink-0 ${pilulaCheia}`}>
            Ver perfil
          </Link>
        )}
      </div>
    </Moldura>
  );
}

function CardArtista({ item, ativo, perto, seguindo, aoEntrar }: Props<"artista">) {
  const p = usePlayer();
  const f = item.faixa;
  useTocarAoAtivar(ativo, f, [f]);
  return (
    <Moldura item={item} rotulo={`Artista para conhecer: ${item.nome}`} aoEntrar={aoEntrar}>
      <Fundo faixa={f} perto={perto} />
      <Base />
      <AlternarFundo faixa={f} tocar={() => p.tocar(f, [f], false)} />
      <Etiqueta>Artista para conhecer</Etiqueta>
      <div className="pointer-events-none relative flex flex-1 flex-col items-center justify-center gap-4 px-4 pt-12 text-center">
        {item.capa ? (
          <img src={item.capa} alt="" width={1600} height={900} decoding="async" loading={perto ? undefined : "lazy"} className={`aspect-video w-[86%] rounded-xl object-cover ${sombraCapa}`} />
        ) : (
          <Avatar foto={item.foto} nome={item.nome} className={`aspect-square w-[45%] max-w-52 ${sombraCapa}`} />
        )}
        <div className="flex max-w-full flex-col items-center gap-1">
          <p translate="no" className="text-2xl leading-tight font-bold text-balance drop-shadow">{item.nome}</p>
          {item.cidade && (
            <p className="flex items-center gap-1 text-sm text-white/80">
              <Pino className="size-4" aria-hidden="true" />
              {item.cidade}
            </p>
          )}
          {item.bio && <p className="line-clamp-2 max-w-[34ch] text-sm text-pretty text-white/85">{item.bio}</p>}
        </div>
      </div>
      <div className="pointer-events-none relative flex flex-col items-center gap-3 px-4 pb-4">
        <p className="flex max-w-full items-center gap-1.5 text-sm text-white/85">
          <Nota className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            Mais ouvida: <span translate="no" className="font-semibold text-white">{f.title}</span>
          </span>
        </p>
        <div className="pointer-events-auto flex items-center gap-2">
          <BotaoSeguir id={item.artistaId} seguindo={seguindo} />
          <Link href={`/perfil/${item.artistaId}`} className={pilulaVazia}>
            Ver perfil
          </Link>
        </div>
      </div>
      {ativo && p.atual?.id === f.id && <Progresso />}
    </Moldura>
  );
}

function SalvarPlaylist({ id }: { id: string }) {
  const { conta, pedirLogin } = useLoginContextual();
  const [salva, setSalva] = useState(false);
  const [pendente, iniciar] = useTransition();
  function alternar() {
    if (conta === false) return pedirLogin("Entre para salvar playlists.");
    iniciar(async () => {
      const r = await alternarSalvar(id);
      if (r.ok) setSalva(!!r.salva);
    });
  }
  return (
    <button type="button" onClick={alternar} disabled={pendente} aria-pressed={salva} className={pilulaVazia}>
      <Bookmark className={`size-5 ${salva ? "text-brand" : ""}`} weight={salva ? "fill" : "regular"} aria-hidden="true" />
      {salva ? "Salva" : "Salvar"}
    </button>
  );
}

function CardPlaylist({ item, ativo, perto, aoEntrar }: Props<"playlist">) {
  const p = usePlayer();
  const f = item.faixa;
  useTocarAoAtivar(ativo, f, item.fila);
  return (
    <Moldura item={item} rotulo={`Playlist ${item.titulo}`} aoEntrar={aoEntrar}>
      <Fundo faixa={f} perto={perto} />
      <Base />
      <AlternarFundo faixa={f} tocar={() => p.tocar(f, item.fila, false)} />
      <Etiqueta>Playlist</Etiqueta>
      <div className="pointer-events-none relative flex flex-1 items-center justify-center px-4 pt-12">
        <div className={`aspect-square w-[72%] max-w-80 rounded-xl ${sombraCapa}`}>
          <CapaPlaylist titulo={item.titulo} faixas={item.mosaico} capa={item.capa} className="size-full" />
        </div>
      </div>
      <div className="pointer-events-none relative flex items-end justify-between gap-3 px-4 pb-4">
        <div className="flex min-w-0 flex-col">
          <p translate="no" className="truncate text-lg leading-6 font-semibold drop-shadow">{item.titulo}</p>
          <p className="truncate text-sm text-white/80">
            {item.curador ? <span translate="no">{item.curador} · </span> : null}
            {item.total} {item.total === 1 ? "faixa" : "faixas"}
          </p>
        </div>
      </div>
      <div className="pointer-events-auto relative flex items-center gap-2 px-4 pb-4">
        <Link href={`/playlist/${item.playlistId}`} className={pilulaCheia}>
          Abrir
        </Link>
        <SalvarPlaylist id={item.playlistId} />
      </div>
      {ativo && p.atual?.id === f.id && <Progresso />}
    </Moldura>
  );
}

/**
 * Vibes v2 (#506): o feed da plataforma, um card por tela de ponta a ponta (do topo até a barra de abas), com encaixe.
 * Cada tipo tem visual e ação próprios (música, story, artista, playlist). Em Vibes o topo e o mini player saem de cena
 * (`data-vibes` no <html>); ao sair, o mini player volta com a faixa que tocava.
 */
export function VibesFeed({ itens, seguidos, agora }: { itens: ItemVibe[]; seguidos: string[]; agora: number }) {
  const [ativo, setAtivo] = useState(0);
  const seg = new Set(seguidos);
  const filaMusicas = itens.flatMap((i) => (i.tipo === "musica" ? [i.faixa] : []));
  useEffect(() => {
    document.documentElement.setAttribute("data-vibes", "");
    return () => document.documentElement.removeAttribute("data-vibes");
  }, []);
  return (
    <div className="tema-escuro fixed inset-x-0 top-0 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))] z-[35] bg-black">
      <div data-testid="vibes-feed" className="mx-auto flex h-full max-w-md snap-y snap-mandatory flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {itens.map((item, i) => {
          // Os 2 cards perto da tela carregam já (pré-carregar o próximo); os demais, só ao chegar perto.
          const comum = { ativo: i === ativo, perto: i <= ativo + 1 && i >= ativo - 1, aoEntrar: () => setAtivo(i) };
          switch (item.tipo) {
            case "musica":
              return <CardMusica key={item.chave} item={item} seguindo={seg.has(item.faixa.artistId)} fila={filaMusicas} {...comum} />;
            case "story":
              return <CardStory key={item.chave} item={item} seguindo={seg.has(item.autorId)} agora={agora} {...comum} />;
            case "artista":
              return <CardArtista key={item.chave} item={item} seguindo={seg.has(item.artistaId)} {...comum} />;
            case "playlist":
              return <CardPlaylist key={item.chave} item={item} seguindo={false} {...comum} />;
          }
        })}
      </div>
    </div>
  );
}
