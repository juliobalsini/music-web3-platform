import "server-only";

import { unstable_rethrow } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { urlCapaPlaylist } from "./capa";
import { editorDemo, playlistDemoEditor } from "./demo-editor";
import { codigoDoErro, contarPresenca, rankPlaylists, type LinhaPresenca, type PlaylistResumo, type Presenca } from "./rules";

type Linha = { id: string; title: string; created_at: string; playlist_tracks: { count: number }[] };

function resumir(l: Linha): PlaylistResumo {
  return { id: l.id, title: l.title, createdAt: l.created_at, trackCount: l.playlist_tracks[0]?.count ?? 0 };
}

/** Playlists públicas ranqueadas. Falha de banco → lista vazia (home nunca quebra). */
export async function listarPlaylistsPublicas(limite = 12): Promise<PlaylistResumo[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("playlists")
      .select("id,title,created_at,playlist_tracks(count)")
      .eq("is_public", true)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(100);
    return rankPlaylists(((data ?? []) as Linha[]).map(resumir)).slice(0, limite);
  } catch {
    return [];
  }
}

export type FaixaDaPlaylist = { id: string; note: string | null; featured: boolean; hidden: boolean };

export type PlaylistPagina = {
  id: string; title: string; description: string | null; capa: string | null; curator: string | null; curatorId: string;
  isPublic: boolean; mine: boolean; saves: number; saved: boolean; faixas: FaixaDaPlaylist[];
  /** Semana ISO do tema com que foi marcada ("2026-47"), ou null. */
  temaSemana: string | null;
  /** Arquivada pelo dono (#271): só ele a vê; o público recebe 404. */
  arquivada?: boolean;
};

export type ResultadoPlaylist =
  | { tipo: "ok"; playlist: PlaylistPagina }
  | { tipo: "ausente" }
  | { tipo: "erro"; codigo: string; passo: string };

type ErroLeitura = { code?: string; message?: string } | null;

/**
 * Lê a playlist separando "não existe / RLS não deixou ver" (ausente) de erro de leitura ou exceção (erro).
 * Erro nunca vira 404: a página mostra o código curto (#326).
 */
export async function lerPlaylist(id: string): Promise<ResultadoPlaylist> {
  let passo = "inicio";
  try {
    if (await editorDemo(id)) return { tipo: "ok", playlist: playlistDemoEditor(id) };
    const supabase = await createClient();
    passo = "getUser";
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user && !u.user.is_anonymous ? u.user.id : null;
    // description vem de migration nova: sem ela cai para a leitura antiga.
    passo = "select-completo";
    let lido: { data: unknown; error: ErroLeitura } = await supabase
      .from("playlists")
      .select("id,title,description,cover_path,tema_semana,curator_id,is_public,archived_at,profiles!curator_id(display_name)")
      .eq("id", id)
      .maybeSingle();
    if (lido.error) {
      console.error("obterPlaylist: passo", passo, "codigo", codigoDoErro(lido.error), uid ? "logado" : "anonimo");
      passo = "select-sem-tema";
      lido = await supabase.from("playlists").select("id,title,description,cover_path,curator_id,is_public,profiles!curator_id(display_name)").eq("id", id).maybeSingle();
    }
    if (lido.error) {
      console.error("obterPlaylist: passo", passo, "codigo", codigoDoErro(lido.error), uid ? "logado" : "anonimo");
      passo = "select-minimo";
      lido = await supabase.from("playlists").select("id,title,curator_id,is_public,profiles!curator_id(display_name)").eq("id", id).maybeSingle();
    }
    if (lido.error) {
      console.error("obterPlaylist: passo", passo, "codigo", codigoDoErro(lido.error), uid ? "logado" : "anonimo");
      return { tipo: "erro", codigo: codigoDoErro(lido.error), passo };
    }
    const p = lido.data as { id: string; title: string; description?: string | null; cover_path?: string | null; tema_semana?: string | null; archived_at?: string | null; curator_id: string; is_public: boolean; profiles: { display_name: string | null } | { display_name: string | null }[] | null } | null;
    if (!p) {
      console.error("obterPlaylist: inexistente-ou-privada", uid ? "logado" : "anonimo");
      return { tipo: "ausente" };
    }
    // hidden/featured vêm de migration nova: sem elas cai para a leitura antiga.
    passo = "playlist_tracks";
    let lidos: { data: unknown; error: ErroLeitura } = await supabase
      .from("playlist_tracks")
      .select("position,note,hidden,featured,tracks(id,title,status)")
      .eq("playlist_id", id)
      .order("position");
    if (lidos.error) {
      console.error("obterPlaylist: passo", passo, "codigo", codigoDoErro(lidos.error));
      passo = "playlist_tracks-antigo";
      lidos = await supabase
        .from("playlist_tracks")
        .select("position,note,tracks(id,title,status)")
        .eq("playlist_id", id)
        .order("position");
    }
    if (lidos.error) {
      console.error("obterPlaylist: passo", passo, "codigo", codigoDoErro(lidos.error));
      return { tipo: "erro", codigo: codigoDoErro(lidos.error), passo };
    }
    const mine = uid === p.curator_id;
    const faixas: FaixaDaPlaylist[] = [];
    for (const i of (lidos.data ?? []) as unknown as {
      note: string | null; hidden?: boolean | null; featured?: boolean | null;
      tracks: { id: string; status: string } | { id: string; status: string }[] | null;
    }[]) {
      // Oculta só para o público; o dono (editor) vê tudo.
      if (i.hidden && !mine) continue;
      const t = Array.isArray(i.tracks) ? i.tracks[0] : i.tracks;
      if (t && t.status === "published") faixas.push({ id: t.id, note: i.note ?? null, featured: !!i.featured, hidden: !!i.hidden });
    }
    const prof = Array.isArray(p.profiles) ? p.profiles[0] : p.profiles;
    // Contagem pública sem expor quem salvou: só o número, lido no servidor.
    let saves = 0;
    try {
      const { count } = await createAdminClient().from("playlist_saves").select("user_id", { count: "exact", head: true }).eq("playlist_id", id);
      saves = count ?? 0;
    } catch {}
    let saved = false;
    if (uid) {
      const { data: s } = await supabase.from("playlist_saves").select("playlist_id").eq("playlist_id", id).eq("user_id", uid).maybeSingle();
      saved = !!s;
    }
    return { tipo: "ok", playlist: { id: p.id, title: p.title, description: p.description ?? null, capa: urlCapaPlaylist(p.id, p.cover_path), curator: prof?.display_name ?? null, curatorId: p.curator_id, isPublic: !!p.is_public, mine, saves, saved, faixas, temaSemana: p.tema_semana ?? null, arquivada: !!p.archived_at } };
  } catch (e) {
    // Sinais internos do Next (leitura dinâmica de cookies, redirect) não podem virar erro nem "não achei".
    unstable_rethrow(e);
    console.error("obterPlaylist: exceção", passo, e instanceof Error ? e.name : "desconhecida");
    return { tipo: "erro", codigo: `exc-${e instanceof Error ? e.name.slice(0, 12) : "desconhecida"}`, passo };
  }
}

/** Só a playlist (metadados e telas que não distinguem erro de ausência). */
export async function obterPlaylist(id: string): Promise<PlaylistPagina | null> {
  const r = await lerPlaylist(id);
  return r.tipo === "ok" ? r.playlist : null;
}

/**
 * Em quantas playlists públicas (de outras pessoas) estão as faixas publicadas do artista. Lê com o
 * cliente da sessão: RLS só deixa ver playlists públicas e esconde apagadas. Falha → zero (a tela não quebra).
 */
export async function presencaEmPlaylists(artistId: string): Promise<Presenca> {
  const vazio: Presenca = { total: 0, porFaixa: new Map(), ids: [] };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("playlist_tracks")
      .select("playlist_id,track_id,hidden,playlists!inner(curator_id,is_public),tracks!inner(artist_id,status)")
      .eq("tracks.artist_id", artistId)
      .eq("tracks.status", "published")
      .eq("playlists.is_public", true)
      .neq("playlists.curator_id", artistId)
      .limit(2000);
    if (error || !data) return vazio;
    return contarPresenca(data as unknown as LinhaPresenca[], artistId);
  } catch {
    return vazio;
  }
}
