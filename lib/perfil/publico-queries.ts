import "server-only";

import { memoEmMemoria } from "@/lib/cache/memoria";
import { mesclar } from "@/lib/preferencias/rules";
import { demoAtivo, PERFIS_DEMO } from "@/lib/radio/demo";
import type { Radio } from "@/lib/radio/queries";
import { createAdminClient } from "@/lib/supabase/admin";

import { DIAS_PUBLICO, MAX_LINHA, rankear } from "./publico.ts";

/**
 * Consultas do perfil público v2 (#405, fatia 2). O RLS não deixa o visitante ler escutas, seguidos nem salvamentos
 * alheios: lê com service_role e devolve só ids já filtrados (cache de 5 min por isolate). Sem service_role (prévias,
 * testes) ou com erro: listas vazias e a linha some. Na demonstração (fora de produção), dados fixos dos perfis demo.
 */

const desde = () => new Date(Date.now() - DIAS_PUBLICO * 24 * 3600 * 1000).toISOString();
const TTL = { ttlMs: 5 * 60_000 } as const;

/** Lado público de ouvinte ligado? (Configurações › Privacidade: perfil público e "Mostrar meu perfil de ouvinte".) */
export async function prefsPublicas(ids: string[]): Promise<Map<string, { perfil: boolean; ouvinte: boolean }>> {
  const r = new Map(ids.map((id) => [id, { perfil: true, ouvinte: true }]));
  if (ids.length === 0) return r;
  try {
    const { data, error } = await createAdminClient().from("user_settings").select("user_id,prefs").in("user_id", ids);
    if (error) return new Map();
    for (const l of (data ?? []) as { user_id: string; prefs: unknown }[]) {
      const p = mesclar(l.prefs);
      r.set(l.user_id, { perfil: p.perfilPublico, ouvinte: p.perfilPublico && p.mostrarOuvindo });
    }
    return r;
  } catch {
    // Sem service_role: só a demonstração tem lado de ouvinte (não dá para conferir a escolha de mais ninguém).
    return new Map(ids.filter((id) => demoAtivo() && id in PERFIS_DEMO).map((id) => [id, { perfil: true, ouvinte: true }]));
  }
}

/** Faixas ouvidas (escutas válidas em 90 dias), uma entrada por escuta, para o ranking. */
async function lerEscutasDe(userId: string): Promise<string[]> {
  try {
    const { data, error } = await createAdminClient()
      .from("listen_events")
      .select("track_id")
      .eq("user_id", userId)
      .eq("is_valid", true)
      .gte("started_at", desde())
      .order("started_at", { ascending: false })
      .limit(5000);
    if (error) return [];
    return ((data ?? []) as { track_id: string }[]).map((l) => l.track_id);
  } catch {
    return [];
  }
}
const escutasEmCache = memoEmMemoria(lerEscutasDe, { ...TTL, chave: (id) => id });

/** Quem a pessoa segue (mais recentes primeiro). */
async function lerSeguindo(userId: string): Promise<string[]> {
  try {
    const { data, error } = await createAdminClient().from("follows").select("followed_id").eq("follower_id", userId).order("created_at", { ascending: false }).limit(50);
    if (error) return [];
    return ((data ?? []) as { followed_id: string }[]).map((l) => l.followed_id);
  } catch {
    return [];
  }
}
const seguindoEmCache = memoEmMemoria(lerSeguindo, { ...TTL, chave: (id) => id });

/** Playlists salvas pela pessoa (mais recentes primeiro). */
async function lerSalvas(userId: string): Promise<string[]> {
  try {
    const { data, error } = await createAdminClient().from("playlist_saves").select("playlist_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
    if (error) return [];
    return ((data ?? []) as { playlist_id: string }[]).map((l) => l.playlist_id);
  } catch {
    return [];
  }
}
const salvasEmCache = memoEmMemoria(lerSalvas, { ...TTL, chave: (id) => id });

/** Quem mais ouviu as faixas do artista em 90 dias (candidatos; o filtro de privacidade vem depois). */
async function lerOuvintesDe(trackIds: string[]): Promise<string[]> {
  if (trackIds.length === 0) return [];
  try {
    const { data, error } = await createAdminClient()
      .from("listen_events")
      .select("user_id")
      .in("track_id", trackIds)
      .eq("is_valid", true)
      .gte("started_at", desde())
      .limit(20000);
    if (error) return [];
    return rankear(((data ?? []) as { user_id: string }[]).map((l) => l.user_id), new Set(), 40);
  } catch {
    return [];
  }
}
const ouvintesEmCache = memoEmMemoria((_artistId: string, trackIds: string[]) => lerOuvintesDe([...trackIds].sort()), {
  ...TTL,
  chave: (artistId, trackIds) => `${artistId}:${trackIds.length}`,
});

/** Faixas de cada playlist pública do playlister, na ordem da playlist e alinhadas a `ids` ("Artistas que curte" e Tocar, #428). */
async function lerFaixasDasPlaylists(ids: string[]): Promise<string[][]> {
  if (ids.length === 0) return [];
  try {
    const { data, error } = await createAdminClient().from("playlist_tracks").select("playlist_id,track_id").in("playlist_id", ids).order("position").limit(5000);
    if (error) return [];
    const por = new Map<string, string[]>();
    for (const l of (data ?? []) as { playlist_id: string; track_id: string }[]) por.set(l.playlist_id, [...(por.get(l.playlist_id) ?? []), l.track_id]);
    return ids.map((id) => por.get(id) ?? []);
  } catch {
    return [];
  }
}

// Demonstração (prévias e E2E, sem banco): Lia Norte ouve e segue os outros perfis demo; Clara Sintonia e
// Rádio do Bairro são fãs dela. Ids fixos de lib/radio/demo.ts.
const D = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const SEGUE_DEMO: Record<string, string[]> = { [D(601)]: [D(602), D(603), D(201)] };
const FAS_DEMO: Record<string, string[]> = { [D(601)]: [D(201), D(202)] };
const SALVAS_DEMO: Record<string, string[]> = { [D(601)]: [] };

function escutasDemo(id: string, radio: Radio): string[] {
  if (id !== D(601)) return [];
  // Ouve mais quem vem primeiro no catálogo demo (de outros artistas), com repetição para ranquear.
  const outras = radio.faixas.filter((f) => f.artistId !== id).map((f) => f.id);
  return outras.flatMap((t, i) => Array<string>(Math.max(1, outras.length - i)).fill(t));
}

export type LadoPublico = {
  /** Lado de ouvinte (some se a pessoa desligou "Mostrar meu perfil de ouvinte"). */
  escutas: string[];
  seguindo: string[];
  salvas: string[];
  /** Artista: fãs com lado de ouvinte público. */
  fas: string[];
  /** Playlister: faixas de cada playlist pública, alinhadas a `papel.playlistIds` (vazio sem banco). */
  faixasDasPlaylists: string[][];
  ouvintePublico: boolean;
};

/** Tudo que o perfil público v2 precisa além do catálogo, em paralelo. */
export async function ladoPublicoV2(id: string, radio: Radio, papel: { trackIds: string[]; playlistIds: string[] }): Promise<LadoPublico> {
  const demo = demoAtivo() && id in { ...SEGUE_DEMO, ...PERFIS_DEMO };
  const [prefs, escutas, seguindo, salvas, candidatos, faixasDasPlaylists] = await Promise.all([
    demo ? new Map([[id, { perfil: true, ouvinte: true }]]) : prefsPublicas([id]),
    demo ? escutasDemo(id, radio) : escutasEmCache(id),
    demo ? (SEGUE_DEMO[id] ?? []) : seguindoEmCache(id),
    demo ? (SALVAS_DEMO[id] ?? []) : salvasEmCache(id),
    demo ? (FAS_DEMO[id] ?? []) : papel.trackIds.length > 0 ? ouvintesEmCache(id, papel.trackIds) : [],
    lerFaixasDasPlaylists(papel.playlistIds),
  ]);
  const ouvintePublico = prefs.get(id)?.ouvinte ?? false;
  // Fãs: só quem deixou o lado de ouvinte público (#405, LGPD), sem o próprio artista.
  const prefsFas = demo ? new Map(candidatos.map((c) => [c, { perfil: true, ouvinte: true }])) : await prefsPublicas(candidatos.filter((c) => c !== id));
  const fas = candidatos.filter((c) => c !== id && prefsFas.get(c)?.ouvinte).slice(0, MAX_LINHA);
  return {
    escutas: ouvintePublico ? escutas : [],
    seguindo: ouvintePublico ? seguindo : [],
    salvas,
    fas,
    faixasDasPlaylists,
    ouvintePublico,
  };
}
