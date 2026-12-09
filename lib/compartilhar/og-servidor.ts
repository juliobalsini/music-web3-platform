import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { resolverAudioBaseUrl } from "@/lib/audio/base-url";
import { signCover } from "@/lib/storage/client";
import { urlDoProxy } from "@/lib/storage/rules";
import { createClient } from "@/lib/supabase/server";

import type { CartaoDados } from "./cartao";
import { chaveOg, ehChaveOg, impressaoOg, type AlvoOg } from "./og";

export type ConteudoOg = { dados: CartaoDados; chave: string; atual: string | null };

async function nome(supabase: SupabaseClient, id: string, padrao: string): Promise<string> {
  const { data } = await supabase.from("profiles").select("display_name").eq("id", id).maybeSingle();
  return (data?.display_name as string | null)?.trim() || padrao;
}

/**
 * Dados do cartão de um item do dono (faixa publicada ou playlist pública), com as capas já em URL do proxy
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

/**
 * og:image por conteúdo (URL absoluta do proxy) ou undefined (a prévia usa /og.jpg).
 * Consulta à parte e tolerante: coluna ausente ou erro nunca derrubam a página.
 */
export async function imagemOg(alvo: AlvoOg, id: string): Promise<string | undefined> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from(alvo === "faixa" ? "tracks" : "playlists").select("og_path").eq("id", id).maybeSingle();
    if (error || !ehChaveOg(data?.og_path)) return undefined;
    return urlDoProxy(data.og_path, resolverAudioBaseUrl(process.env.NEXT_PUBLIC_AUDIO_BASE_URL));
  } catch {
    return undefined;
  }
}
