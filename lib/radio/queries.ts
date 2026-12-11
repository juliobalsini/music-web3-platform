import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

import { memoEmMemoria } from "@/lib/cache/memoria";

import { aoMudarCatalogo } from "./cache-catalogo";
import { dadosDemo, demoAtivo } from "./demo";
import { totalOuvindo } from "./home";
import { emAltaPorSalvamentos, maisPlaylistados, playlistersEmDestaque, recemPublicadas, rodizioDePlaylists, type PlaylistDoHub } from "@/lib/playlists/hub";
import { gerador } from "@/lib/rodizio";
import { destaquesDoTemaAnterior, faixasDoTema, marcadasNaSemana, temaAtual, type TemaAtual } from "@/lib/playlists/tema";
import { urlCapaPlaylist } from "@/lib/playlists/capa";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicKey, getSupabaseUrl, retentarConsultas } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { fetchMedido } from "@/lib/supabase/tempo";

import {
  descobertas,
  fluxoRadio,
  horaEmBrasilia,
  menosOuvidas,
  novidades,
  ouvindoAgora,
  programacao,
  rankingEmAlta,
  rankingPlaylistsPorEscutas,
  SEMANA,
  montarAlbuns,
  type AlbumResumo,
  type FaixaListada,
  type ItemRanking,
  type Programa,
} from "./rules";


export type PlaylisterResumo = { id: string; name: string; playlists: number; faixas: number; topPlaylistId: string };
export type PlaylistSemana = {
  id: string; title: string; curator: string | null; curatorId: string; trackCount: number;
  /** Primeira faixa da playlist: a capa dela ilustra a playlist. */
  capa: { id: string; title: string; hasCover: boolean } | null;
  /** Até 4 primeiras faixas (mosaico 2×2 da vitrine, #338). */
  mosaico?: { id: string; title: string; hasCover: boolean }[];
  /** Capa própria (URL da rota do app), se o curador enviou uma. */
  capaPropria?: string | null;
  createdAt?: string;
};

export type Hub = {
  /** Mais salvas em 7 dias. */
  emAlta: (PlaylistSemana & { salvos: number })[];
  /** Publicadas nas últimas 72 h (#271). */
  recentes: PlaylistSemana[];
  /** Rodízio ponderado por salvamentos e escutas, com vez para quem tem pouca audiência (#271); gira a cada 10 min. */
  rodizio: PlaylistSemana[];
  playlisters: { id: string; name: string; salvos: number; seguidores: number; playlists: number; topPlaylistId: string }[];
  /** Ranking semanal de artistas por playlists em que entraram. */
  playlistados: { id: string; name: string; posicao: number; playlists: number }[];
  /** Tema da semana: o tema (sempre), as playlists marcadas nesta semana e os destaques do tema anterior. */
  tema: { atual: TemaAtual; marcadas: PlaylistSemana[]; destaques: (PlaylistSemana & { salvos: number })[]; faixas: string[] };
};

export type Radio = {
  /** Hub de playlists (cada seção só aparece com o mínimo de itens: `secaoVisivel`). */
  hub: Hub;
  faixas: FaixaListada[];
  emAlta: ItemRanking<FaixaListada>[];
  descobertas: FaixaListada[];
  /** true = escolhidas por playlisters; false = fallback "menos ouvidas" (sem curadoria ainda). */
  descobertasCuradas: boolean;
  novidades: FaixaListada[];
  albuns: AlbumResumo[];
  playlisters: PlaylisterResumo[];
  playlists: PlaylistSemana[];
  /** Todas as playlists públicas com faixas (perfis públicos). */
  todasPlaylists: PlaylistSemana[];
  programa: { atual: Programa | null; proximo: Programa | null };
  /** Faixa "No ar" e a fila que segue (playlist do programa no horário; senão, o fluxo do Player On). */
  noAr: { faixa: FaixaListada; fila: FaixaListada[]; continuo: boolean } | null;
  /** Ouvintes agora, contando você: nunca menos de 1 (sem service_role, só você). */
  ouvindo: number;
  /** Seguidores por perfil (só contagens, sem quem segue). */
  seguidores: Record<string, number>;
  /** Salvamentos por playlist, desde sempre (só contagens). */
  salvos: Record<string, number>;
};

const VAZIO: Radio = {
  hub: { emAlta: [], recentes: [], rodizio: [], playlisters: [], playlistados: [], tema: { atual: temaAtual(0), marcadas: [], destaques: [], faixas: [] } },
  faixas: [],
  emAlta: [],
  descobertas: [],
  descobertasCuradas: false,
  novidades: [],
  albuns: [],
  playlisters: [],
  playlists: [],
  todasPlaylists: [],
  programa: { atual: null, proximo: null },
  noAr: null,
  ouvindo: 1,
  salvos: {},
  seguidores: {},
};

type Cliente = Awaited<ReturnType<typeof createClient>>;
type LinhaTrack = {
  id: string; title: string; artist_id: string; duration_sec: number | null; cover_key?: string | null;
  created_at: string; composer?: string | null; performers?: string | null; album?: string | null; label?: string | null; genre?: string | null; mood?: string | null; album_id?: string | null; track_no?: number | null;
};
type LinhaPlaylist = {
  id: string; title: string; curator_id: string; created_at: string; published_at?: string | null; tema_semana?: string | null; cover_path?: string | null;
  playlist_tracks: { track_id: string; note?: string | null; position: number; hidden?: boolean | null; featured?: boolean | null; added_at?: string | null }[];
};
type LinhaPrograma = { id: string; title: string; start_hour: number; end_hour: number; playlist_id: string; curator_id: string };

type LinhaAlbum = { id: string; title: string; kind: string; artist_id: string; created_at: string };

const COLUNAS_BASE = "id,title,artist_id,duration_sec,created_at";
const COLUNAS_FICHA = `${COLUNAS_BASE},cover_key,composer,performers,album,label`;
const COLUNAS_GM = `${COLUNAS_FICHA},genre,mood`;
const COLUNAS_TRACKS = `${COLUNAS_GM},album_id,track_no`;

function adminOuNulo(): Cliente | null {
  try {
    return createAdminClient() as unknown as Cliente;
  } catch {
    return null;
  }
}

/**
 * Faixas publicadas. Sem embeds (ambiguidade ou coluna ausente derrubava a lista inteira em silêncio):
 * colunas completas → colunas base → mesma leitura com service_role (só `status = published`, o mesmo
 * filtro da policy pública). Erros vão para o log do servidor, nunca para a página.
 */
async function lerFaixasPublicadas(supabase: Cliente): Promise<LinhaTrack[]> {
  const admin = adminOuNulo();
  const tentativas: { rotulo: string; cliente: Cliente; colunas: string }[] = [
    { rotulo: "completa", cliente: supabase, colunas: COLUNAS_TRACKS },
    { rotulo: "genero-clima", cliente: supabase, colunas: COLUNAS_GM },
    { rotulo: "ficha", cliente: supabase, colunas: COLUNAS_FICHA },
    { rotulo: "base", cliente: supabase, colunas: COLUNAS_BASE },
    ...(admin
      ? [
          { rotulo: "admin completa", cliente: admin, colunas: COLUNAS_TRACKS },
          { rotulo: "admin base", cliente: admin, colunas: COLUNAS_BASE },
        ]
      : []),
  ];
  for (const t of tentativas) {
    let q = t.cliente.from("tracks").select(t.colunas).eq("status", "published");
    // service_role ignora RLS: repete à mão o filtro da policy "apagadas não aparecem".
    if (t.rotulo.startsWith("admin")) q = q.is("deleted_at", null);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(200);
    if (error) {
      console.error(`[radio] faixas (${t.rotulo}):`, error.message);
      continue;
    }
    // Vazio pelo cliente comum: confirma com service_role antes de aceitar "sem faixas".
    if ((data ?? []).length > 0 || t.rotulo.startsWith("admin")) return (data ?? []) as unknown as LinhaTrack[];
  }
  return [];
}

async function lerNomes(supabase: Cliente, ids: string[]): Promise<Map<string, string>> {
  const nomes = new Map<string, string>();
  if (ids.length === 0) return nomes;
  const admin = adminOuNulo();
  for (const cliente of admin ? [supabase, admin] : [supabase]) {
    const { data, error } = await cliente.from("profiles").select("id,display_name").in("id", ids);
    if (error) {
      console.error("[radio] perfis:", error.message);
      continue;
    }
    for (const p of (data ?? []) as { id: string; display_name: string | null }[]) if (p.display_name) nomes.set(p.id, p.display_name);
    if (nomes.size >= ids.length) break;
  }
  return nomes;
}

async function lerPlaylists(supabase: Cliente): Promise<LinhaPlaylist[]> {
  for (const colunas of [
    "id,title,curator_id,created_at,published_at,tema_semana,cover_path,playlist_tracks(track_id,note,position,hidden,featured,added_at)",
    "id,title,curator_id,created_at,tema_semana,cover_path,playlist_tracks(track_id,note,position,hidden,featured,added_at)",
    "id,title,curator_id,created_at,tema_semana,playlist_tracks(track_id,note,position,hidden,featured,added_at)",
    "id,title,curator_id,created_at,playlist_tracks(track_id,note,position,hidden,featured,added_at)",
    "id,title,curator_id,created_at,playlist_tracks(track_id,note,position,hidden,featured)",
    "id,title,curator_id,created_at,playlist_tracks(track_id,note,position)",
    "id,title,curator_id,created_at,playlist_tracks(track_id,position)",
  ]) {
    // Arquivada (#271) nunca entra no catálogo, nem para o dono (a RLS deixa o dono vê-la; o service_role, todos).
    const { data, error } = await supabase.from("playlists").select(colunas).eq("is_public", true).is("archived_at", null).order("created_at", { ascending: false }).limit(100);
    // Faixas ocultas pelo curador não entram em contagens, notas nem na fila "No ar".
    if (!error) {
      return ((data ?? []) as unknown as LinhaPlaylist[]).map((p) => ({ ...p, playlist_tracks: p.playlist_tracks.filter((i) => !i.hidden) }));
    }
    console.error("[radio] playlists:", error.message);
  }
  return [];
}

async function lerProgramas(supabase: Cliente): Promise<LinhaPrograma[]> {
  const { data, error } = await supabase.from("programs").select("id,title,start_hour,end_hour,playlist_id,curator_id").order("start_hour");
  if (error) console.error("[radio] programas:", error.message);
  return (data ?? []) as LinhaPrograma[];
}

/** Álbuns/EPs (tabela nova: sem ela, lista vazia e a Rádio segue sem o filtro Álbuns). */
async function lerAlbuns(supabase: Cliente): Promise<LinhaAlbum[]> {
  const { data, error } = await supabase.from("albums").select("id,title,kind,artist_id,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) {
    console.error("[radio] álbuns:", error.message);
    return [];
  }
  return (data ?? []) as LinhaAlbum[];
}

/** Leituras públicas da Rádio (iguais para todos), já com contagens agregadas. */
type CatalogoPublico = {
  tracks: LinhaTrack[];
  pls: LinhaPlaylist[];
  progs: LinhaPrograma[];
  albuns: LinhaAlbum[];
  nomes: [string, string][];
  escutas: { track_id: string; started_at: string }[];
  likes: [string, number][];
  /** Salvamentos de playlists (só playlist e data: nunca quem salvou). */
  salvamentos: [string, string][];
  /** Seguidores por perfil (só a contagem). */
  seguidores: [string, number][];
  /** Batidas dos últimos 3 min (para "N ouvindo"); `null` sem service_role. */
  batidas: { user_id: string; last_beat_at: string | null }[] | null;
};

/** Cliente sem cookies (papel anônimo do Postgres): o resultado não depende de quem pede, então pode ir ao cache. */
function clientePublico(): Cliente {
  const url = getSupabaseUrl();
  return createSupabaseClient(url, getSupabasePublicKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { retry: retentarConsultas(url) },
    global: { fetch: fetchMedido() },
  }) as unknown as Cliente;
}

type Agregados = Pick<CatalogoPublico, "escutas" | "likes" | "batidas" | "salvamentos" | "seguidores">;

/** Agregados que o RLS não deixa o visitante ler: só contagens, via service_role no servidor (5 consultas em paralelo). */
async function lerAgregados(agora: number): Promise<Agregados> {
  const vazio: Agregados = { escutas: [], likes: [], batidas: null, salvamentos: [], seguidores: [] };
  try {
    const admin = createAdminClient();
    const [v, l, o, sv, sg] = await Promise.all([
      admin
        .from("listen_events")
        .select("track_id,started_at")
        .eq("is_valid", true)
        .order("started_at", { ascending: false })
        .limit(20000),
      admin.from("track_reactions").select("track_id").eq("kind", "like").limit(20000),
      admin
        .from("listen_events")
        .select("user_id,last_beat_at")
        .gte("last_beat_at", new Date(agora - 3 * 60 * 1000).toISOString())
        .limit(2000),
      // Hub de playlists: contagens de salvamentos e seguidores, sem ler quem salvou/segue.
      admin.from("playlist_saves").select("playlist_id,created_at").order("created_at", { ascending: false }).limit(20000),
      admin.from("follows").select("followed_id").limit(20000),
    ]);
    if (sv.error) console.error("[radio] salvamentos:", sv.error.message);
    if (sg.error) console.error("[radio] seguidores:", sg.error.message);
    const likes = new Map<string, number>();
    const seguidores = new Map<string, number>();
    for (const r of (sg.data ?? []) as { followed_id: string }[]) seguidores.set(r.followed_id, (seguidores.get(r.followed_id) ?? 0) + 1);
    for (const r of (l.data ?? []) as { track_id: string }[]) likes.set(r.track_id, (likes.get(r.track_id) ?? 0) + 1);
    return {
      escutas: (v.data ?? []) as Agregados["escutas"],
      likes: [...likes],
      batidas: !v.error && !o.error ? ((o.data ?? []) as NonNullable<Agregados["batidas"]>) : null,
      salvamentos: ((sv.data ?? []) as { playlist_id: string; created_at: string }[]).map((r) => [r.playlist_id, r.created_at]),
      seguidores: [...seguidores],
    };
  } catch {
    return vazio; // sem service_role (prévias/testes): contagens zeradas
  }
}

/**
 * Catálogo público em cache por 60 s (em memória, limpo ao publicar/editar: `catalogoMudou`).
 * Antes cada visita à Home (e cada toque na logo) refazia ~8 consultas, incluindo até 20 mil escutas.
 * Nada aqui depende de cookies: dados por usuário (quem sou eu, demo, histórico) ficam fora do cache.
 */
async function lerCatalogoPublico(): Promise<CatalogoPublico> {
  const supabase = clientePublico();
  const agora = Date.now();
  // Duas idas ao banco (#354): leituras do catálogo e contagens juntas; depois só os nomes (dependem dos ids).
  const [tracks, pls, progs, albuns, agregados] = await Promise.all([
    lerFaixasPublicadas(supabase).catch(() => [] as LinhaTrack[]),
    lerPlaylists(supabase).catch(() => [] as LinhaPlaylist[]),
    lerProgramas(supabase).catch(() => [] as LinhaPrograma[]),
    lerAlbuns(supabase).catch(() => [] as LinhaAlbum[]),
    lerAgregados(agora),
  ]);
  const ids = new Set([...tracks.map((t) => t.artist_id), ...pls.map((p) => p.curator_id), ...progs.map((p) => p.curator_id)]);
  const nomes = await lerNomes(supabase, [...ids]).catch(() => new Map<string, string>());
  const { escutas, likes, batidas, salvamentos, seguidores } = agregados;
  return { tracks, pls, progs, albuns, nomes: [...nomes], escutas, likes, batidas, salvamentos, seguidores };
}

/** Leitura do catálogo com o tempo no log (Workers Logs): mede as idas ao banco sem dado pessoal (#354). */
async function lerCatalogoMedido(): Promise<CatalogoPublico> {
  const inicio = Date.now();
  const cat = await lerCatalogoPublico();
  console.info(`[tempo] catalogo ${Date.now() - inicio}ms`);
  return cat;
}

// 60 s por isolate (o `unstable_cache` não persiste no OpenNext sem `incrementalCache`; DECISIONS 154).
const catalogoPublico = memoEmMemoria(lerCatalogoMedido, { ttlMs: 60_000 });
aoMudarCatalogo(catalogoPublico.invalidar);

/** Tudo da Rádio numa leitura por requisição. Cada parte falha sozinha: nunca derruba as faixas. */
export const carregarRadio = cache(async (): Promise<Radio> => {
  await connection(); // dados por requisição (nunca pré-renderizar no build)
  try {
    const supabase = await createClient();
    const agora = Date.now();
    const [cat, meuId, jar] = await Promise.all([
      catalogoPublico(),
      supabase.auth.getUser().then((r) => r.data.user?.id ?? null).catch(() => null),
      cookies(),
    ]);
    // Cookie `radioon_sem_demo` (só vale fora de produção) deixa o E2E conferir o estado vazio.
    const demo = demoAtivo() && !jar.has("radioon_sem_demo") ? dadosDemo(agora) : null;
    const tracks = [...cat.tracks, ...((demo?.tracks ?? []) as unknown as LinhaTrack[])];
    const pls = [...cat.pls, ...((demo?.playlists ?? []) as unknown as LinhaPlaylist[])];
    const progs = [...cat.progs, ...((demo?.programs ?? []) as unknown as LinhaPrograma[])];
    const albunsReais = cat.albuns;
    const nomes = new Map(cat.nomes);
    for (const [k, v] of demo?.nomes ?? []) nomes.set(k, v);
    const nomeDe = (id: string) => nomes.get(id) ?? null;

    const plays = new Map<string, number>();
    const likes = new Map(cat.likes);
    let escutas = cat.escutas;
    let outros: number | null = cat.batidas ? ouvindoAgora(cat.batidas.filter((l) => l.user_id !== meuId), agora) : null;
    if (demo) {
      escutas = [...escutas, ...demo.escutas];
      for (const r of demo.curtidas) likes.set(r.track_id, (likes.get(r.track_id) ?? 0) + 1);
      outros = outros ?? 3;
    }
    for (const e of escutas) plays.set(e.track_id, (plays.get(e.track_id) ?? 0) + 1);

    const playlists = pls.filter((p) => p.playlist_tracks.length > 0);
    const emPlaylists = new Map<string, number>();
    const notas = new Map<string, { note: string; by: string | null }>();
    for (const p of playlists) {
      for (const it of p.playlist_tracks) {
        emPlaylists.set(it.track_id, (emPlaylists.get(it.track_id) ?? 0) + 1);
        if (it.note?.trim() && !notas.has(it.track_id)) notas.set(it.track_id, { note: it.note.trim(), by: nomeDe(p.curator_id) });
      }
    }

    const faixas: FaixaListada[] = tracks.map((t) => ({
      id: t.id,
      title: t.title,
      artistId: t.artist_id,
      artistName: nomeDe(t.artist_id) ?? "Artista",
      durationSec: t.duration_sec,
      hasCover: !!t.cover_key,
      createdAt: t.created_at,
      composer: t.composer ?? null,
      performers: t.performers ?? null,
      album: t.album ?? null,
      label: t.label ?? null,
      genre: t.genre ?? null,
      mood: t.mood ?? null,
      albumId: t.album_id ?? null,
      trackNo: t.track_no ?? null,
      plays: plays.get(t.id) ?? 0,
      likes: likes.get(t.id) ?? 0,
      note: notas.get(t.id)?.note ?? null,
      playlister: notas.get(t.id)?.by ?? null,
    }));

    const porCurador = new Map<string, PlaylisterResumo>();
    for (const p of playlists) {
      const r = porCurador.get(p.curator_id) ?? { id: p.curator_id, name: nomeDe(p.curator_id) ?? "Playlister", playlists: 0, faixas: 0, topPlaylistId: p.id };
      r.playlists += 1;
      r.faixas += p.playlist_tracks.length;
      porCurador.set(p.curator_id, r);
    }
    const faixaPorId = new Map(faixas.map((f) => [f.id, f]));
    const resumo = (p: LinhaPlaylist): PlaylistSemana => {
      const ordem = [...p.playlist_tracks].sort((a, b) => a.position - b.position).flatMap((i) => faixaPorId.get(i.track_id) ?? []);
      const mosaico = ordem.slice(0, 4).map((f) => ({ id: f.id, title: f.title, hasCover: f.hasCover }));
      return {
        id: p.id, title: p.title, curator: nomeDe(p.curator_id), curatorId: p.curator_id, trackCount: p.playlist_tracks.length,
        capa: mosaico[0] ?? null, mosaico, capaPropria: urlCapaPlaylist(p.id, p.cover_path), createdAt: p.created_at,
      };
    };
    const semana = playlists.filter((p) => agora - Date.parse(p.created_at) < SEMANA);
    const base = semana.length > 0 ? semana : playlists;

    const programas: Programa[] = progs.map((p) => ({
      id: p.id, title: p.title, startHour: p.start_hour, endHour: p.end_hour,
      curatorName: nomeDe(p.curator_id), playlistId: p.playlist_id,
    }));

    const emAlta = rankingEmAlta(faixas, escutas, agora);
    const curadas = descobertas(faixas, plays, emPlaylists);
    const programa = programacao(programas, horaEmBrasilia(agora));
    const porId = new Map(faixas.map((f) => [f.id, f]));
    let noAr: Radio["noAr"] = null;
    const pl = programa.atual ? playlists.find((p) => p.id === programa.atual!.playlistId) : undefined;
    const doPrograma = pl
      ? [...pl.playlist_tracks].sort((a, b) => a.position - b.position).map((i) => porId.get(i.track_id)).filter((f): f is FaixaListada => !!f)
      : [];
    if (doPrograma.length > 0) {
      // Rodízio determinístico: a faixa muda a cada 10 min, igual para todos os ouvintes.
      const i = Math.floor(agora / 600_000) % doPrograma.length;
      noAr = { faixa: doPrograma[i], fila: [...doPrograma.slice(i), ...doPrograma.slice(0, i)], continuo: false };
    } else if (faixas.length > 0) {
      // Player On: fluxo contínuo (novidades + pouco ouvidas + curtidas), mesmo giro para todos (10 min).
      const fluxo = fluxoRadio(faixas, Math.floor(agora / 600_000));
      noAr = { faixa: fluxo[0], fila: fluxo, continuo: true };
    }

    const doHub: PlaylistDoHub[] = playlists.map((p) => ({
      id: p.id,
      curatorId: p.curator_id,
      itens: p.playlist_tracks.map((i) => ({ trackId: i.track_id, addedAt: i.added_at ?? null })),
    }));
    const salvamentos = [...cat.salvamentos, ...(demo?.salvamentos ?? [])].map(([playlistId, createdAt]) => ({ playlistId, createdAt }));
    const seguidores = new Map(cat.seguidores);
    for (const [k, n] of demo?.seguidores ?? []) seguidores.set(k, (seguidores.get(k) ?? 0) + n);
    const plPorId = new Map(playlists.map((p) => [p.id, p]));
    const comTema = playlists.map((p) => ({ id: p.id, tema: p.tema_semana ?? null }));
    const recentes = recemPublicadas(playlists.map((p) => ({ id: p.id, publicadaEm: p.published_at ?? p.created_at })), agora);
    const salvosTotal = new Map<string, number>();
    for (const s of salvamentos) salvosTotal.set(s.playlistId, (salvosTotal.get(s.playlistId) ?? 0) + 1);
    const audiencia = new Map(seguidores);
    for (const p of playlists) audiencia.set(p.curator_id, (audiencia.get(p.curator_id) ?? 0) + (salvosTotal.get(p.id) ?? 0));
    const rodizio = rodizioDePlaylists(
      playlists.map((p) => ({ id: p.id, curatorId: p.curator_id, salvos: salvosTotal.get(p.id) ?? 0, escutas: p.playlist_tracks.reduce((n, i) => n + (plays.get(i.track_id) ?? 0), 0) })),
      audiencia,
      gerador(Math.floor(agora / 600_000)),
      { excluir: new Set(recentes) },
    );
    const hub: Hub = {
      emAlta: emAltaPorSalvamentos(doHub, salvamentos, agora).map(({ id, salvos }) => ({ ...resumo(plPorId.get(id)!), salvos })),
      recentes: recentes.map((id) => resumo(plPorId.get(id)!)),
      rodizio: rodizio.map((id) => resumo(plPorId.get(id)!)),
      playlisters: playlistersEmDestaque(doHub, salvamentos, seguidores).map((r) => ({ ...r, name: nomeDe(r.id) ?? "Playlister" })),
      playlistados: maisPlaylistados(doHub, new Map(faixas.map((f) => [f.id, f.artistId])), agora).map((a) => ({ ...a, name: nomeDe(a.id) ?? "Artista" })),
      tema: {
        atual: temaAtual(agora),
        marcadas: marcadasNaSemana(comTema, agora).map((id) => resumo(plPorId.get(id)!)),
        destaques: destaquesDoTemaAnterior(comTema, salvamentos, agora).map(({ id, salvos }) => ({ ...resumo(plPorId.get(id)!), salvos })),
        faixas: faixasDoTema(
          playlists.map((p) => ({ tema: p.tema_semana ?? null, faixas: [...p.playlist_tracks].sort((a, b) => a.position - b.position).map((i) => i.track_id) })),
          agora,
        ).filter((id) => faixaPorId.has(id)),
      },
    };

    return {
      hub,
      seguidores: Object.fromEntries(seguidores),
      salvos: salvamentos.reduce<Record<string, number>>((m, s) => ((m[s.playlistId] = (m[s.playlistId] ?? 0) + 1), m), {}),
      faixas,
      noAr,
      emAlta,
      descobertas: curadas.length > 0 ? curadas : menosOuvidas(faixas),
      descobertasCuradas: curadas.length > 0,
      novidades: novidades(faixas),
      albuns: montarAlbuns([...albunsReais, ...(demo?.albums ?? [])], faixas, nomeDe),
      playlisters: [...porCurador.values()].sort((a, b) => b.faixas - a.faixas || b.playlists - a.playlists).slice(0, 8),
      playlists: rankingPlaylistsPorEscutas(base, escutas, agora)
        .slice(0, 8)
        .map(resumo),
      todasPlaylists: playlists.map(resumo),
      programa,
      ouvindo: totalOuvindo(outros ?? 0),
    };
  } catch (e) {
    console.error("[radio] falha geral:", e instanceof Error ? e.message : e);
    return VAZIO;
  }
});

export type ReacoesUsuario = { like: Set<string>; save: Set<string>; support: Set<string> };

/** Reações do usuário logado (RLS: só as próprias). Sem sessão → conjuntos vazios. */
export async function reacoesDoUsuario(): Promise<ReacoesUsuario> {
  const r: ReacoesUsuario = { like: new Set(), save: new Set(), support: new Set() };
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("track_reactions").select("track_id,kind").limit(2000);
    for (const l of (data ?? []) as { track_id: string; kind: keyof ReacoesUsuario }[]) r[l.kind]?.add(l.track_id);
  } catch {
    /* vazio */
  }
  return r;
}

/** "Continue ouvindo": faixas distintas das últimas escutas do usuário (RLS própria). */
export async function continuarOuvindo(userId: string, faixas: FaixaListada[], limite = 10): Promise<FaixaListada[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("listen_events")
      .select("track_id,started_at")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(60);
    const porId = new Map(faixas.map((f) => [f.id, f]));
    const vistos = new Set<string>();
    const lista: FaixaListada[] = [];
    for (const e of (data ?? []) as { track_id: string }[]) {
      const f = porId.get(e.track_id);
      if (f && !vistos.has(f.id)) {
        vistos.add(f.id);
        lista.push(f);
      }
      if (lista.length === limite) break;
    }
    return lista;
  } catch {
    return [];
  }
}
