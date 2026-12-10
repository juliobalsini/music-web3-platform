import "server-only";

import { memoEmMemoria } from "@/lib/cache/memoria";
import { createAdminClient } from "@/lib/supabase/admin";

import { DIAS_OUVINTES, ouvintesNoPeriodo } from "./ouvintes";

/**
 * Ouvintes do mês do artista: pessoas diferentes com escuta válida nas faixas dele em 28 dias.
 * O RLS não deixa o visitante ler escutas alheias: lê com service_role e devolve só o número (cache de 5 min).
 * Sem service_role (prévias/testes) ou com erro: `null` (a linha some).
 */
async function lerOuvintesDoMes(trackIds: string[]): Promise<number | null> {
  if (trackIds.length === 0) return 0;
  try {
    const agora = Date.now();
    const { data, error } = await createAdminClient()
      .from("listen_events")
      .select("user_id,started_at")
      .in("track_id", trackIds)
      .eq("is_valid", true)
      .gte("started_at", new Date(agora - DIAS_OUVINTES * 24 * 60 * 60 * 1000).toISOString())
      .limit(20000);
    if (error) return null;
    return ouvintesNoPeriodo((data ?? []) as { user_id: string; started_at: string }[], agora);
  } catch {
    return null;
  }
}

// 5 min por isolate (o `unstable_cache` não persiste no OpenNext sem `incrementalCache`; DECISIONS 154).
const ouvintesEmCache = memoEmMemoria((_artistId: string, trackIds: string[]) => lerOuvintesDoMes([...trackIds].sort()), {
  ttlMs: 5 * 60_000,
  chave: (artistId, trackIds) => `${artistId}:${trackIds.length}`,
});

export function ouvintesDoMes(artistId: string, trackIds: string[]): Promise<number | null> {
  return ouvintesEmCache(artistId, trackIds);
}
