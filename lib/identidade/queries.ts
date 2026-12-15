import "server-only";

import { derivarPapeis, type FatosDoPapel, type Papel } from "@/lib/identidade/papeis";
import type { createClient } from "@/lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof createClient>>;

/**
 * Papéis da conta derivados no servidor (#398): faixa publicada → Artista; playlist pública (não arquivada) →
 * Playlister. Duas contagens sem linhas (head). Falha de leitura conta como zero (o `role` ainda vale).
 */
export async function conquistasDaConta(supabase: Cliente, userId: string): Promise<Omit<FatosDoPapel, "role">> {
  const contar = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0).catch(() => 0);
  const [faixasPublicadas, playlistsPublicas] = await Promise.all([
    contar(supabase.from("tracks").select("id", { count: "exact", head: true }).eq("artist_id", userId).eq("status", "published").is("deleted_at", null)),
    contar(supabase.from("playlists").select("id", { count: "exact", head: true }).eq("curator_id", userId).eq("is_public", true).is("archived_at", null)),
  ]);
  return { faixasPublicadas, playlistsPublicas };
}

export async function papeisDaConta(supabase: Cliente, userId: string, role: string | null): Promise<Papel[]> {
  return derivarPapeis({ role, ...(await conquistasDaConta(supabase, userId)) });
}
