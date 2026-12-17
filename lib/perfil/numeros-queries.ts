import "server-only";

import { faixasQueSeguram, fatiasDeOrigem, ouvintesPorOrigem } from "@/lib/listen/origem";
import { porcentagens } from "@/lib/perfil/painel";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Números do painel que dependem da origem da escuta e dos stories (#427). Cada leitura falha sozinha (bloco some).
 * Ouvinte e visualizações: cliente da sessão (RLS: só as próprias linhas / os próprios stories). Ouvintes do artista,
 * escutas vindas das playlists e votos de enquete: service_role (o RLS não deixa ler escutas e votos alheios).
 */
export type NumerosExtras = {
  origemOuvinte: { rotulo: string; pct: number }[];
  origemArtista: { rotulo: string; pct: number }[];
  seguram: { id: string; pct: number }[];
  stories: { vistas: number; votos: number };
};

export const EXTRAS_VAZIOS: NumerosExtras = { origemOuvinte: [], origemArtista: [], seguram: [], stories: { vistas: 0, votos: 0 } };

const SEMANA = 7 * 86_400_000;
const MES = 30 * 86_400_000;
const pcts = (f: { rotulo: string; valor: number }[]) => porcentagens(f).map(({ rotulo, pct }) => ({ rotulo, pct })).filter((x) => x.pct > 0);
const seguro = <T,>(p: PromiseLike<T>, padrao: T): Promise<T> => Promise.resolve(p).catch(() => padrao);

export async function numerosExtras(
  userId: string,
  o: { trackIds: string[]; playlistIds: string[]; storyIds: string[]; duracao: ReadonlyMap<string, number> },
  agora: number,
): Promise<NumerosExtras> {
  const semana = new Date(agora - SEMANA).toISOString();
  const mes = new Date(agora - MES).toISOString();
  const supabase = await createClient();
  const admin = o.trackIds.length || o.playlistIds.length || o.storyIds.length ? createAdminClient() : null;
  const [ouvinte, artista, playlists, vistas, votos] = await Promise.all([
    seguro(
      supabase.from("listen_events").select("origem,seconds_listened").eq("user_id", userId).gte("started_at", semana).not("origem", "is", null).limit(5000).then((r) => (r.error ? [] : (r.data ?? []) as { origem: string; seconds_listened: number }[])),
      [],
    ),
    admin && o.trackIds.length
      ? seguro(
          admin.from("listen_events").select("user_id,origem,started_at").in("track_id", o.trackIds).eq("is_valid", true).neq("user_id", userId).gte("started_at", semana).not("origem", "is", null).limit(10000).then((r) => (r.error ? [] : (r.data ?? []) as { user_id: string; origem: string; started_at: string }[])),
          [],
        )
      : [],
    admin && o.playlistIds.length
      ? seguro(
          admin.from("listen_events").select("track_id,seconds_listened").eq("origem", "playlist").in("origem_ref", o.playlistIds).neq("user_id", userId).gte("started_at", mes).limit(10000).then((r) => (r.error ? [] : (r.data ?? []) as { track_id: string; seconds_listened: number }[])),
          [],
        )
      : [],
    o.storyIds.length
      ? seguro(supabase.from("story_views").select("story_id", { count: "exact", head: true }).in("story_id", o.storyIds).neq("viewer_id", userId).gte("created_at", semana).then((r) => r.count ?? 0), 0)
      : 0,
    admin && o.storyIds.length
      ? seguro(admin.from("story_enquete_votos").select("story_id", { count: "exact", head: true }).in("story_id", o.storyIds).gte("created_at", semana).then((r) => r.count ?? 0), 0)
      : 0,
  ]);
  return {
    origemOuvinte: pcts(fatiasDeOrigem(ouvinte.map((e) => ({ origem: e.origem, valor: e.seconds_listened })))),
    origemArtista: pcts(fatiasDeOrigem(ouvintesPorOrigem(artista))),
    seguram: faixasQueSeguram(playlists, o.duracao),
    stories: { vistas, votos },
  };
}

/** Demonstração (E2E, perfil da Lia Norte): valores fixos, nada lido do banco. */
export function numerosExtrasDemo(faixasDasPlaylists: string[]): NumerosExtras {
  return {
    origemOuvinte: [{ rotulo: "Rádio", pct: 46 }, { rotulo: "Playlists", pct: 31 }, { rotulo: "Busca", pct: 14 }, { rotulo: "Outros", pct: 9 }],
    origemArtista: [{ rotulo: "Rádio", pct: 52 }, { rotulo: "Playlists", pct: 27 }, { rotulo: "Link", pct: 13 }, { rotulo: "Outros", pct: 8 }],
    seguram: faixasDasPlaylists.slice(0, 3).map((id, i) => ({ id, pct: 92 - i * 7 })),
    stories: { vistas: 318, votos: 42 },
  };
}
