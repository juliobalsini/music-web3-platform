"use client";
/* eslint-disable @next/next/no-img-element -- capas do bucket e fotos do Google por URL; sem otimizador (cota). */

import { Trilho } from "@/components/ds/interativos";
import { useMemo, useState, type ReactNode } from "react";

import { CapaArte } from "@/components/capa";
import { Logo } from "@/components/logo";
import { useVistos } from "@/components/stories-vistos";
import { capaGerada } from "@/lib/radio/rules";
import { sementeDaVisita } from "@/lib/rodizio";
import { gruposDoExplorar, linhaDaHome, type CardHome } from "@/lib/stories/bio";
import type { GrupoStories, Story } from "@/lib/stories/rules";
import { primeiroNaoVisto, tudoVisto, type FaixaDoStory, type Posicao } from "@/lib/stories/viewer";

// O visualizador só aparece depois de um toque: sai do JS inicial da Home e do Explorar (revisão pré-beta, fatia 2).
// Import manual em vez de `next/dynamic`: sem Suspense, a troca não depende de timers (relógio congelado nos E2E).
type Visualizador = typeof import("@/components/visualizador-stories").VisualizadorStories;
const carregarVisualizador = () => import("@/components/visualizador-stories").then((m) => m.VisualizadorStories);
// Começa a baixar no primeiro toque ou foco da linha, antes do clique terminar.
const precarregar = () => void carregarVisualizador();

function Avatar({ g }: { g: GrupoStories }) {
  const foto = g.stories[0]?.bio?.foto;
  if (g.isPlatform) {
    return (
      <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full border-2 border-night-900 bg-night-800">
        <Logo className="h-5 w-auto" alt="" />
      </span>
    );
  }
  if (foto) return <img src={foto} alt="" width={36} height={36} referrerPolicy="no-referrer" className="size-9 rounded-full border-2 border-night-900 object-cover" />;
  return (
    <span aria-hidden="true" style={{ background: capaGerada(g.authorName).fundo }} className="flex size-9 items-center justify-center rounded-full border-2 border-night-900 text-sm font-bold text-white">
      {g.authorName.charAt(0).toUpperCase()}
    </span>
  );
}

/**
 * Fundo do card: foto do artista (bio), capa da faixa do story, ou o gradiente do perfil. Os primeiros cards já aparecem
 * na tela (um deles costuma ser o LCP): carregam sem `lazy`; os demais, só ao rolar.
 */
function Fundo({ story, faixa, visivel }: { story: Story; faixa: FaixaDoStory | null; visivel: boolean }) {
  const loading = visivel ? undefined : "lazy";
  if (story.bio) return <img src={story.bio.foto} alt="" loading={loading} referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />;
  if (!faixa) return null;
  return faixa.hasCover ? (
    <img src={`/api/tracks/${faixa.id}/capa`} alt="" loading={loading} className="absolute inset-0 size-full object-cover" />
  ) : (
    <CapaArte title={faixa.title} className="absolute inset-0 size-full !rounded-none" />
  );
}

/**
 * Card vertical de story (mesmo componente na Home e no Explorar). Bio: foto do artista em destaque, nome e gênero.
 * Novidade: story postado por quem a pessoa segue, com anel âmbar e selo "Novo".
 */
function CartaoStory({ g, tipo, vistos, faixas, visivel, onAbrir }: { g: GrupoStories; tipo: CardHome["tipo"] | "postado"; vistos: ReadonlySet<string>; faixas: Record<string, FaixaDoStory>; visivel: boolean; onAbrir: () => void }) {
  const visto = tudoVisto(g, vistos);
  const alvo = g.stories.find((s) => !vistos.has(s.id)) ?? g.stories[g.stories.length - 1];
  const faixa = alvo.trackId ? (faixas[alvo.trackId] ?? null) : null;
  const bio = alvo.bio;
  const linha = bio ? (bio.genero ?? alvo.body ?? faixa?.title ?? "") : (alvo.body?.split("\n")[0] || (faixa ? faixa.title : alvo.hasImage ? "Imagem" : "Story"));
  const n = g.stories.length;
  // A novidade já tem o selo "Novo" no topo: embaixo, só a contagem.
  const status = bio ? (visto ? "Visto" : alvo.playlist ? "Ouvir" : "Conhecer") : visto ? "Visto" : tipo === "novidade" || n > 1 ? `${n} ${n === 1 ? "story" : "stories"}` : "Novo";
  const destaque = !visto && (tipo === "novidade" || tipo === "boas-vindas" || tipo === "postado");
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={alvo.playlist ? `Nova playlist ${alvo.playlist.titulo}, de ${g.authorName}` : bio ? `Conhecer ${g.authorName}` : `Ver stories de ${g.authorName}`}
      data-a11y-nome="cartao"
      data-visto={visto ? "sim" : "nao"}
      data-tipo={tipo}
      className={`tema-escuro relative flex text-white aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-xl p-2.5 text-left transition-opacity ${visto ? "opacity-75" : ""} ${
        destaque ? "ring-2 ring-brand ring-offset-2 ring-offset-fundo" : ""
      }`}
      style={{ background: g.isPlatform ? undefined : capaGerada(g.authorName).fundo }}
    >
      {g.isPlatform && <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-night-800 to-night-900" />}
      <Fundo story={alvo} faixa={faixa} visivel={visivel} />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night-900/90 via-night-900/15 to-night-900/30" />
      <span className="relative flex items-start justify-between gap-1">
        {bio ? <span /> : <Avatar g={g} />}
        {tipo === "novidade" && !visto && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-[0.6875rem] font-bold text-night-900">Novo</span>
        )}
      </span>
      <span className="relative flex flex-col gap-0.5">
        <span className="truncate text-sm font-bold">{g.authorName}</span>
        {linha && <span className="line-clamp-2 text-xs text-white/90">{linha}</span>}
        <span className="text-xs font-semibold text-white/80">{status}</span>
      </span>
    </button>
  );
}

/** Bolinha de story (#475): avatar de ~64 px com anel âmbar enquanto houver story não visto e o nome curto embaixo. */
function Bolinha({ g, vistos, faixas, visivel, onAbrir }: { g: GrupoStories; vistos: ReadonlySet<string>; faixas: Record<string, FaixaDoStory>; visivel: boolean; onAbrir: () => void }) {
  const visto = tudoVisto(g, vistos);
  const alvo = g.stories.find((s) => !vistos.has(s.id)) ?? g.stories[g.stories.length - 1];
  const faixa = alvo.trackId ? (faixas[alvo.trackId] ?? null) : null;
  const curto = g.isPlatform ? "radioOn" : g.authorName.split(/\s+/)[0];
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={alvo.bio ? `Conhecer ${g.authorName}` : `Ver stories de ${g.authorName}`}
      data-visto={visto ? "sim" : "nao"}
      className="foco-claro flex w-[4.5rem] flex-col items-center gap-1 rounded-lg"
    >
      <span className={`relative size-16 overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-[var(--ds-bg)] ${visto ? "ring-[var(--ds-borda)]" : "ring-brand"}`} style={{ background: g.isPlatform ? undefined : capaGerada(g.authorName).fundo }}>
        {g.isPlatform ? (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-night-900">
            <Logo className="h-8 w-auto" alt="" />
          </span>
        ) : g.stories[0]?.bio?.foto || faixa ? (
          <Fundo story={g.stories[0]?.bio ? g.stories[0] : alvo} faixa={faixa} visivel={visivel} />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white">{g.authorName.charAt(0).toUpperCase()}</span>
        )}
      </span>
      <span translate="no" className={`w-full truncate text-center text-xs ${visto ? "text-[var(--ds-texto-2)]" : "font-semibold"}`}>{curto}</span>
    </button>
  );
}

/**
 * Linha horizontal de cards de story. Home ("Artistas para conhecer"): bios de artistas, com o story de boas-vindas
 * (visitante novo) e os stories novos de quem a pessoa segue no início. Explorar ("Stories"): postados de quem segue,
 * postados recentes, bios não vistas, bios vistas. Todos abrem o mesmo visualizador em tela cheia.
 */
export function LinhaStories({
  modo,
  titulo: tituloProp,
  rotulo,
  bios,
  postados,
  seguidos: seguidosIds,
  visitante = false,
  faixas,
  agora,
  semBios,
  formato = "cards",
}: {
  modo: "home" | "explorar" | "autor";
  /** "bolinhas" (#475): avatares redondos com anel e nome curto, numa linha só (topo da Rádio, padrão Instagram). */
  formato?: "cards" | "bolinhas";
  /** Título da seção (padrão por modo). */
  titulo?: string;
  /** Nome acessível da seção quando não há título visível (padrão: o título ou "Stories"). */
  rotulo?: string;
  bios: Story[];
  /** Stories postados ativos (últimas 24 h), inclusive o de boas-vindas da radioOn. */
  postados: Story[];
  seguidos: string[];
  /** Sem conta: o story de boas-vindas abre a linha da Home até ser visto. */
  visitante?: boolean;
  faixas: Record<string, FaixaDoStory>;
  agora: number;
  /** Home sem nenhum artista com story de bio (sem foto ainda): a lista simples de artistas. */
  semBios?: ReactNode;
}) {
  const vistos = useVistos();
  const seguidos = useMemo(() => new Set(seguidosIds), [seguidosIds]);
  const cards = useMemo<{ grupo: GrupoStories; tipo: CardHome["tipo"] | "postado" }[]>(() => {
    // Perfil e Rádio: cada story do autor é um card (um grupo de um story só), o mais recente primeiro.
    if (modo === "autor") return postados.map((st) => ({ grupo: { authorId: st.id, authorName: st.authorName, isPlatform: st.isPlatform, stories: [st] }, tipo: "postado" as const }));
    // Rodízio por visita (#271): a semente vem do instante do servidor, igual na renderização e na hidratação.
    const semente = sementeDaVisita(agora);
    if (modo === "home") return linhaDaHome({ bios, postados, seguidos, vistos, visitante, agora, semente });
    return gruposDoExplorar({ bios, postados, seguidos, vistos, agora, semente }).map((g) => ({ grupo: g, tipo: g.stories[0]?.bio ? "bio" : "postado" }));
  }, [modo, bios, postados, seguidos, vistos, visitante, agora]);
  const [aberto, setAberto] = useState<{ grupos: GrupoStories[]; inicio: Posicao } | null>(null);
  const [VisualizadorStories, setVisualizador] = useState<Visualizador | null>(null);

  const reserva = bios.length === 0 ? semBios : null;
  if (cards.length === 0 && !reserva) return null;
  const grupos = cards.map((c) => c.grupo);
  const abrir = (idx: number) => {
    setAberto({ grupos, inicio: { g: idx, i: primeiroNaoVisto(grupos[idx], vistos) } });
    void carregarVisualizador().then((v) => setVisualizador(() => v));
  };
  const titulo = tituloProp ?? (modo === "home" ? "Artistas para conhecer" : "Stories");

  return (
    <section aria-label={rotulo ?? (titulo || "Stories")} className="flex flex-col gap-2">
      {titulo && <h2 className="text-lg font-bold">{titulo}</h2>}
      {cards.length > 0 && formato === "bolinhas" && (
        <ul data-testid="stories-bolinhas" className="-mx-4 flex gap-3 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-1 [scrollbar-width:none]" onPointerDown={precarregar} onFocus={precarregar}>
          {cards.map((c, idx) => (
            <li key={c.grupo.authorId} className="shrink-0">
              <Bolinha g={c.grupo} vistos={vistos} faixas={faixas} visivel={idx < 6} onAbrir={() => abrir(idx)} />
            </li>
          ))}
        </ul>
      )}
      {cards.length > 0 && formato === "cards" && <Trilho visiveis={2} data-testid={modo === "home" ? "linha-artistas" : modo === "autor" ? "stories-autor" : "stories-linha"} onPointerDown={precarregar} onFocus={precarregar} className="pt-1">
        {cards.map((c, idx) => (
          <li key={c.grupo.authorId} className="snap-start">
            <CartaoStory g={c.grupo} tipo={c.tipo} vistos={vistos} faixas={faixas} visivel={idx < 3} onAbrir={() => abrir(idx)} />
          </li>
        ))}
      </Trilho>}
      {reserva}
      {aberto && VisualizadorStories && <VisualizadorStories grupos={aberto.grupos} faixas={faixas} agora={agora} inicio={aberto.inicio} seguidos={seguidosIds} onFechar={() => setAberto(null)} />}
    </section>
  );
}

/**
 * Destaques do perfil (#271, item 3): círculos com a capa do 1º story e o nome dado pelo autor; abrem no visualizador
 * padrão, um destaque por grupo (passa ao próximo no fim).
 */
export function LinhaDestaques({ destaques, faixas, agora }: { destaques: { id: string; titulo: string; stories: Story[] }[]; faixas: Record<string, FaixaDoStory>; agora: number }) {
  const [aberto, setAberto] = useState<{ grupos: GrupoStories[]; inicio: Posicao } | null>(null);
  const [VisualizadorStories, setVisualizador] = useState<Visualizador | null>(null);
  // O grupo leva o autor real (o visualizador liga nome e foto ao perfil); o nome do destaque fica no círculo.
  const grupos = useMemo<GrupoStories[]>(
    () => destaques.map((d) => ({ authorId: d.stories[0]?.authorId ?? "", authorName: d.stories[0]?.authorName ?? d.titulo, isPlatform: false, stories: d.stories })),
    [destaques],
  );
  if (grupos.length === 0) return null;
  const abrir = (idx: number) => {
    setAberto({ grupos, inicio: { g: idx, i: 0 } });
    void carregarVisualizador().then((v) => setVisualizador(() => v));
  };
  return (
    <section aria-labelledby="titulo-destaques" className="flex flex-col gap-2" data-testid="destaques">
      <h2 id="titulo-destaques" className="text-lg font-bold">Destaques</h2>
      <ul className="-mx-1 flex gap-3 overflow-x-auto overscroll-x-contain px-1 pb-1" onPointerDown={precarregar} onFocus={precarregar}>
        {destaques.map((d, idx) => {
          const primeiro = d.stories[0];
          const faixa = primeiro?.trackId ? (faixas[primeiro.trackId] ?? null) : null;
          return (
            <li key={d.id} className="shrink-0">
              <button type="button" onClick={() => abrir(idx)} aria-label={`Ver destaque ${d.titulo}`} className="foco-claro flex w-20 flex-col items-center gap-1.5 rounded-lg">
                <span className="relative size-16 overflow-hidden rounded-full ring-2 ring-[var(--ds-borda)] ring-offset-2 ring-offset-[var(--ds-bg)]" style={{ background: capaGerada(d.titulo).fundo }}>
                  {primeiro && <Fundo story={primeiro} faixa={faixa} visivel={idx < 4} />}
                </span>
                <span className="w-full truncate text-center text-xs font-semibold">{d.titulo}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {aberto && VisualizadorStories && <VisualizadorStories grupos={aberto.grupos} faixas={faixas} agora={agora} inicio={aberto.inicio} seguidos={[]} onFechar={() => setAberto(null)} />}
    </section>
  );
}
