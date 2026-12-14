import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { resolverAudioBaseUrl } from "@/lib/audio/base-url";
import { signCover } from "@/lib/storage/client";
import { urlDoProxy } from "@/lib/storage/rules";
import { createClient } from "@/lib/supabase/server";

import { generosDoArtista } from "@/lib/perfil/identidade";
import { chaveDaRota } from "@/lib/perfil/foto";
import { fotoSegura } from "@/lib/stories/bio";

import type { CartaoDados } from "./cartao";
import { chaveOg, escolherChaveOg, impressaoOg, TABELA_OG, type AlvoOg } from "./og";

export type ConteudoOg = { dados: CartaoDados; chave: string; atual: string | null };

async function nome(supabase: SupabaseClient, id: string, padrao: string): Promise<string> {
  const { data } = await supabase.from("profiles").select("display_name").eq("id", id).maybeSingle();
  return (data?.display_name as string | null)?.trim() || padrao;
}

/**
 * Dados do cartão de um item do dono (faixa publicada, playlist pública, álbum com faixa publicada ou o próprio
 * perfil), com as capas já em URL do proxy
 * (CORS liberado para o app, então o canvas não fica "sujo"). null: não é do dono, não existe ou não é público.
 */
export async function conteudoOg(supabase: SupabaseClient, userId: string, alvo: AlvoOg, id: string): Promise<ConteudoOg | null> {
  if (alvo === "faixa") {
    const { data: t } = await supabase.from("tracks").select("id,title,artist_id,cover_key,status,og_path").eq("id", id).maybeSingle();
    if (!t || t.artist_id !== userId || t.status !== "published") return null;
    const base = { tipo: "faixa" as const, titulo: t.title as string, artista: await nome(supabase, userId, "Artista") };
    const capaKey = (t.cover_key as string | null) ?? null;
    const chave = chaveOg(userId, alvo, id, impressaoOg(base, [capaKey]));
    return { dados: { ...base, capa: capaKey ? await signCover(capaKey) : undefined }, chave, atual: (t.og_path as string | null) ?? null };
  }
  if (alvo === "album") return conteudoAlbum(supabase, userId, id);
  if (alvo === "perfil") return id === userId ? conteudoPerfil(supabase, userId) : null;
  const { data: p } = await supabase.from("playlists").select("id,title,curator_id,is_public,cover_path,og_path").eq("id", id).maybeSingle();
  if (!p || p.curator_id !== userId || !p.is_public) return null;
  const { data: itens } = await supabase
    .from("playlist_tracks")
    .select("position,hidden,tracks(cover_key,status)")
    .eq("playlist_id", id)
    .order("position");
  const visiveis = ((itens ?? []) as unknown as { hidden: boolean | null; tracks: { cover_key: string | null; status: string } | null }[])
    .filter((i) => !i.hidden && i.tracks?.status === "published");
  const capaPropria = (p.cover_path as string | null) ?? null;
  const chaves = capaPropria ? [capaPropria] : visiveis.map((i) => i.tracks?.cover_key ?? null).filter((k): k is string => !!k).slice(0, 4);
  const base = { tipo: "playlist" as const, titulo: p.title as string, curador: await nome(supabase, userId, "radioOn"), faixas: visiveis.length };
  const chave = chaveOg(userId, alvo, id, impressaoOg(base, chaves));
  return { dados: { ...base, capas: await Promise.all(chaves.map((k) => signCover(k))) }, chave, atual: (p.og_path as string | null) ?? null };
}

async function conteudoAlbum(supabase: SupabaseClient, userId: string, id: string): Promise<ConteudoOg | null> {
  const { data: a } = await supabase.from("albums").select("id,title,artist_id,created_at,deleted_at,og_path").eq("id", id).maybeSingle();
  if (!a || a.artist_id !== userId || a.deleted_at) return null;
  const { data: faixas } = await supabase
    .from("tracks")
    .select("cover_key,track_no")
    .eq("album_id", id)
    .eq("status", "published")
    .order("track_no", { ascending: true, nullsFirst: false })
    .limit(1);
  // Álbum sem faixa publicada não aparece para ninguém: sem cartão.
  if (!faixas?.length) return null;
  const capaKey = (faixas[0].cover_key as string | null) ?? null;
  const ano = new Date(a.created_at as string).getUTCFullYear();
  const base = { tipo: "album" as const, titulo: a.title as string, artista: await nome(supabase, userId, "Artista"), ano: Number.isFinite(ano) ? ano : null };
  const chave = chaveOg(userId, "album", id, impressaoOg(base, [capaKey]));
  return { dados: { ...base, capa: capaKey ? await signCover(capaKey) : undefined }, chave, atual: (a.og_path as string | null) ?? null };
}

async function conteudoPerfil(supabase: SupabaseClient, userId: string): Promise<ConteudoOg | null> {
  const { data: p } = await supabase.from("profiles").select("display_name,avatar_url,deleted_at,og_path").eq("id", userId).maybeSingle();
  if (!p || p.deleted_at) return null;
  const [{ data: faixas }, { count: playlists }] = await Promise.all([
    supabase.from("tracks").select("genre").eq("artist_id", userId).eq("status", "published"),
    supabase.from("playlists").select("id", { count: "exact", head: true }).eq("curator_id", userId).eq("is_public", true),
  ]);
  const artista = (faixas?.length ?? 0) > 0;
  // Sem faixa nem playlist pública o perfil não tem o que mostrar: fica com a imagem da marca.
  if (!artista && !playlists) return null;
  // Foto própria (rota do app) vira a chave no bucket, servida pelo proxy com CORS; a do Google já libera CORS.
  const foto = fotoSegura(p.avatar_url as string | null);
  const propria = foto?.startsWith("/api/perfil/") ? new URL(foto, "https://x.invalid") : null;
  const chaveFoto = propria ? chaveDaRota(userId, propria.searchParams.get("v")) : null;
  const base = {
    tipo: "perfil" as const,
    nome: (p.display_name as string | null)?.trim() || "radioOn",
    papel: artista ? ("Artista" as const) : ("Playlister" as const),
    generos: generosDoArtista((faixas ?? []) as { genre: string | null }[]),
  };
  const fotoUrl = chaveFoto ? await signCover(chaveFoto) : foto && !propria && /^https:/.test(foto) ? foto : undefined;
  const chave = chaveOg(userId, "perfil", userId, impressaoOg(base, [chaveFoto ?? fotoUrl ?? null]));
  return { dados: { ...base, foto: fotoUrl }, chave, atual: (p.og_path as string | null) ?? null };
}

/**
 * og:image por conteúdo (URL absoluta do proxy): a do dono (og_path) ou a gerada no Actions (og_auto, #385);
 * undefined = a prévia usa /og.jpg.
 * Consulta à parte e tolerante: coluna ausente ou erro nunca derrubam a página.
 */
export async function imagemOg(alvo: AlvoOg, id: string): Promise<string | undefined> {
  try {
    const supabase = await createClient();
    const { tabela, dono } = TABELA_OG[alvo];
    // og_auto (#385) pode não existir ainda (migration pendente): cai na leitura só de og_path.
    let r = await supabase.from(tabela).select(`og_path,og_auto,${dono}`).eq("id", id).maybeSingle();
    if (r.error) r = await supabase.from(tabela).select(`og_path,${dono}`).eq("id", id).maybeSingle();
    const linha = r.data as Record<string, unknown> | null;
    if (r.error || !linha) return undefined;
    const chave = escolherChaveOg({ og_path: linha.og_path, og_auto: linha.og_auto, dono: String(linha[dono]) }, alvo, id);
    return chave ? urlDoProxy(chave, resolverAudioBaseUrl(process.env.NEXT_PUBLIC_AUDIO_BASE_URL)) : undefined;
  } catch {
    return undefined;
  }
}
