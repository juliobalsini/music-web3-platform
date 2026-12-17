import "server-only";

import { cookies } from "next/headers";

import { presencaEmPlaylists } from "@/lib/playlists/queries";
import { fotoDaConta } from "@/lib/perfil/foto";
import { SOBRE_VAZIO, type Sobre } from "@/lib/perfil/sobre";
import { IDENTIDADE_VAZIA, type Identidade } from "@/lib/perfil/identidade";
import { identidadeDePerfil, sobreDePerfil } from "@/lib/stories/bio-queries";
import { demoAtivo } from "@/lib/radio/demo";
import type { Radio } from "@/lib/radio/queries";
import { getResumoConta, getSessaoAny } from "@/lib/session";
import { metricasDoArtista, type PainelArtista } from "@/lib/tracks/queries";
import { agregarMetricas, resumoArtista, type EscutaDatada } from "@/lib/tracks/rules";

/** Dados crus do próprio perfil (#231), iguais para a conta real e para a demonstração do E2E. */
export type DadosPerfil = {
  userId: string;
  role: string | null;
  anonimo: boolean;
  /** Grava ajustes também na conta (falso na demonstração e para visitante anônimo). */
  comConta: boolean;
  conta: { nome: string; foto: string | null; fotoPropria: boolean } | null;
  seguidores: number;
  seguindo: number;
  pontos: { id: string; amount: number; reason: string; created_at: string }[];
  erroPontos: boolean;
  escutas: { track_id: string; seconds_listened: number; is_valid: boolean; started_at: string }[];
  /** Só de quem tem papel de artista (null = indisponível). */
  painel: PainelArtista | null;
  emPlaylists: number;
  perfilArtista: { bio: string | null; avatar_url: string | null } | null;
  sobre: Sobre;
  identidade: Identidade;
  stories: { id: string; body: string | null; created_at: string; hidden: boolean; track_id: string | null }[];
  playlists: { id: string; title: string; is_public: boolean; faixas: string[]; arquivada?: boolean }[];
};

/**
 * Perfil logado no E2E: a prévia não tem conta de teste. Só fora de produção, com o cookie `radioon_demo_perfil=1`,
 * /minha-radio mostra um perfil de demonstração (artista e playlister) montado do catálogo demo; nada é gravado na conta.
 */
export const COOKIE_DEMO_PERFIL = "radioon_demo_perfil";

export async function perfilDemoAtivo(): Promise<boolean> {
  if (!demoAtivo()) return false;
  return (await cookies()).get(COOKIE_DEMO_PERFIL)?.value === "1";
}

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const LIA = id(601);
/** Dona do perfil de demonstração (E2E): Lia Norte. */
export const ID_DEMO_PERFIL = LIA;

/** Demonstração: Lia Norte (artista demo) com playlist publicada, rascunho, escutas e pontos. */
export function dadosDemo(radio: Radio, agora: number): DadosPerfil {
  const minhas = radio.faixas.filter((f) => f.artistId === LIA);
  const outras = radio.faixas.filter((f) => f.artistId !== LIA);
  const dia = (n: number, h = 12) => new Date(agora - n * 86_400_000 - h * 60_000).toISOString();
  const escutas = outras.slice(0, 6).flatMap((f, i) => [0, 1, 2].map((d) => ({ track_id: f.id, seconds_listened: 90 + i * 10, is_valid: true, started_at: dia(d + (i % 3), i) })));
  const linhas: EscutaDatada[] = minhas.flatMap((f, i) => Array.from({ length: 4 + i * 3 }, (_, k) => ({ track_id: f.id, is_valid: true, user_id: id(900 + (k % 5)), started_at: dia(k % 7) })));
  const mapa = agregarMetricas(linhas);
  const lista = minhas.map((f) => ({ id: f.id, title: f.title }));
  const publicada = radio.todasPlaylists[0];
  return {
    userId: LIA,
    role: "artist",
    anonimo: false,
    comConta: false,
    conta: { nome: "Lia Norte", foto: "/demo/artista-lia.svg", fotoPropria: true },
    seguidores: 12,
    seguindo: 4,
    pontos: [
      { id: "demo-p1", amount: 1, reason: "listen", created_at: dia(0) },
      { id: "demo-p2", amount: 1, reason: "listen", created_at: dia(1) },
    ],
    erroPontos: false,
    escutas,
    painel: { faixas: lista.map((faixa) => ({ faixa, metrica: mapa.get(faixa.id) ?? { trackId: faixa.id, escutas: 0, ouvintes: 0 } })), resumo: resumoArtista(linhas, lista, agora) },
    emPlaylists: 2,
    sobre: SOBRE_VAZIO,
    identidade: IDENTIDADE_VAZIA,
    perfilArtista: { bio: "Canções de porto, violão e voz para ouvir devagar.", avatar_url: "/demo/artista-lia.svg" },
    // #271: um story vencido (no Arquivo), para criar um Destaque no E2E.
    stories: [{ id: id(505), body: "Gravando a voz do refrão novo.", created_at: dia(3), hidden: false, track_id: minhas[0]?.id ?? null }],
    playlists: [
      ...(publicada ? [{ id: publicada.id, title: "Porto de domingo", is_public: true, faixas: outras.slice(0, 5).map((f) => f.id) }] : []),
      { id: id(701), title: "Rascunho de teste", is_public: false, faixas: outras.slice(0, 2).map((f) => f.id) },
      // #271: arquivada pelo dono (some do público; só ele a vê em Arquivadas).
      { id: id(703), title: "Verão que passou", is_public: true, faixas: outras.slice(0, 3).map((f) => f.id), arquivada: true },
    ],
  };
}

/** Conta real (ou visitante anônimo). Cada leitura falha sozinha. RLS: só os dados do próprio usuário. */
export async function carregarDadosPerfil(): Promise<DadosPerfil | null> {
  const sessao = await getSessaoAny();
  if (!sessao) return null;
  const { supabase, userId, role, anonimo } = sessao;
  const contarFollows = (coluna: "followed_id" | "follower_id") =>
    anonimo ? Promise.resolve(0) : Promise.resolve(supabase.from("follows").select("followed_id", { count: "exact", head: true }).eq(coluna, userId)).then((r) => r.count ?? 0).catch(() => 0);
  const artista = role === "artist" && !anonimo;
  const [{ data: pontos, error: erroPontos }, { data: eventos }, resumo, seguidores, seguindo, painel, { data: stories }, { data: playlists }, perfilArtista, sobre, identidade, user] = await Promise.all([
    supabase.from("points_ledger").select("id,amount,reason,created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("listen_events").select("track_id,seconds_listened,is_valid,started_at").order("started_at", { ascending: false }).limit(5000),
    anonimo ? null : getResumoConta().catch(() => null),
    contarFollows("followed_id"),
    contarFollows("follower_id"),
    artista ? metricasDoArtista(userId) : Promise.resolve(null),
    // RLS: o autor enxerga os próprios stories, inclusive os ocultos por denúncias.
    anonimo ? { data: [] } : supabase.from("stories").select("id,body,created_at,hidden,track_id").eq("author_id", userId).is("bio", null).order("created_at", { ascending: false }).limit(60),
    anonimo ? { data: [] } : supabase.from("playlists").select("id,title,is_public,archived_at,playlist_tracks(track_id)").eq("curator_id", userId).order("created_at", { ascending: false }).limit(30),
    artista ? Promise.resolve(supabase.from("profiles").select("bio,avatar_url").eq("id", userId).maybeSingle()).then((r) => r.data).catch(() => null) : Promise.resolve(null),
    artista ? sobreDePerfil(userId) : Promise.resolve(SOBRE_VAZIO),
    artista ? identidadeDePerfil(userId) : Promise.resolve(IDENTIDADE_VAZIA),
    anonimo ? null : supabase.auth.getUser().then((r) => r.data.user).catch(() => null),
  ]);
  const temFaixas = !!painel && painel.faixas.length > 0;
  const presenca = temFaixas ? await presencaEmPlaylists(userId) : null;
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  return {
    userId,
    role,
    anonimo,
    comConta: !anonimo,
    conta: resumo?.logado ? { nome: resumo.nome ?? "Você", foto: resumo.foto, fotoPropria: !!fotoDaConta(meta, userId)?.startsWith("/") } : null,
    seguidores,
    seguindo,
    pontos: pontos ?? [],
    erroPontos: !!erroPontos,
    escutas: eventos ?? [],
    painel,
    emPlaylists: presenca?.total ?? 0,
    perfilArtista: (perfilArtista ?? null) as DadosPerfil["perfilArtista"],
    sobre,
    identidade,
    stories: (stories ?? []) as DadosPerfil["stories"],
    playlists: ((playlists ?? []) as { id: string; title: string; is_public: boolean; archived_at: string | null; playlist_tracks: { track_id: string }[] }[]).map((p) => ({
      id: p.id,
      title: p.title,
      is_public: p.is_public,
      arquivada: !!p.archived_at,
      faixas: (p.playlist_tracks ?? []).map((t) => t.track_id),
    })),
  };
}
