import "server-only";

import { urlFotoPerfil } from "@/lib/perfil/foto";
import { mesclar } from "@/lib/preferencias/rules";
import { STORY_BOAS_VINDAS_ID } from "@/lib/radio/home";
import { PERFIS_DEMO } from "@/lib/radio/demo";
import type { PlaylistSemana, Radio } from "@/lib/radio/queries";
import type { FaixaListada } from "@/lib/radio/rules";
import { fotoSegura } from "@/lib/stories/bio";
import { fotosDePerfis } from "@/lib/stories/bio-queries";
import { agruparPorAutor, ativo, inicioDoTrecho, type Story } from "@/lib/stories/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { artistasParaConhecer, MAX_SEGMENTOS, misturar, ordenarMusicas, TOTAL_VIBES, type ItemVibe } from "./mistura";

type PerfilVibe = { bio: string | null; cidade: string | null; foto: string | null; capa: string | null; publico: boolean };
type Linha = { id: string; bio: string | null; avatar_url: string | null; deleted_at: string | null; cidade?: string | null; capa_key?: string | null };

/** Bio, cidade, foto e capa de alguns artistas numa consulta só (demo ou banco). Sem banco → mapa vazio (o card usa o que tem). */
async function perfisDeArtistas(ids: string[]): Promise<Map<string, PerfilVibe>> {
  const r = new Map<string, PerfilVibe>();
  for (const id of ids) if (id in PERFIS_DEMO) r.set(id, { bio: PERFIS_DEMO[id].bio, cidade: null, foto: PERFIS_DEMO[id].foto, capa: null, publico: true });
  const reais = ids.filter((id) => !r.has(id));
  if (reais.length === 0) return r;
  let linhas: Linha[] = [];
  const ocultos = new Set<string>();
  try {
    const admin = createAdminClient();
    const [p, s] = await Promise.all([
      admin.from("profiles").select("id,bio,avatar_url,deleted_at,cidade,capa_key").in("id", reais),
      admin.from("user_settings").select("user_id,prefs").in("user_id", reais),
    ]);
    if (!p.error) linhas = (p.data ?? []) as Linha[];
    // Perfil privado não entra na vitrine (a preferência não é pública: só o servidor lê).
    for (const l of (s.data ?? []) as { user_id: string; prefs: unknown }[]) if (!mesclar(l.prefs).perfilPublico) ocultos.add(l.user_id);
  } catch {
    /* sem service_role (prévias): perfis são de leitura pública */
  }
  if (linhas.length === 0) {
    try {
      const { data } = await (await createClient()).from("profiles").select("id,bio,avatar_url,deleted_at").in("id", reais);
      linhas = (data ?? []) as Linha[];
    } catch {
      /* sem banco */
    }
  }
  for (const l of linhas) {
    if (l.deleted_at) continue;
    r.set(l.id, {
      bio: l.bio?.trim() || null,
      cidade: l.cidade?.trim() || null,
      foto: fotoSegura(l.avatar_url),
      capa: typeof l.capa_key === "string" ? urlFotoPerfil(l.id, l.capa_key) : null,
      publico: !ocultos.has(l.id),
    });
  }
  return r;
}

/** Playlists com faixas tocáveis, as mais recentes primeiro; a fila é o mosaico que estiver no catálogo (a 1ª toca). */
function playlistsDoFeed(playlists: PlaylistSemana[], porId: Map<string, FaixaListada>): Extract<ItemVibe, { tipo: "playlist" }>[] {
  return [...playlists]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .flatMap((p) => {
      const fila = (p.mosaico ?? (p.capa ? [p.capa] : [])).map((m) => porId.get(m.id)).filter((f): f is FaixaListada => !!f);
      if (fila.length === 0) return [];
      return [{ tipo: "playlist" as const, chave: `p-${p.id}`, playlistId: p.id, titulo: p.title, curador: p.curator, total: p.trackCount, mosaico: p.mosaico ?? [], capa: p.capaPropria ?? null, faixa: fila[0], fila }];
    });
}

/**
 * Feed de Vibes (#506): mistura no servidor de músicas, stories das últimas 24 h (um card por autor), artistas para
 * conhecer e playlists, nas proporções de `PESOS`. Sem serviço pago: só o catálogo já carregado e duas consultas leves.
 */
export async function montarVibes(radio: Radio, stories: Story[], seguidos: ReadonlySet<string>, agora: number): Promise<ItemVibe[]> {
  const porId = new Map(radio.faixas.map((f) => [f.id, f]));
  const musicas: ItemVibe[] = ordenarMusicas(radio.novidades, radio.descobertas, radio.faixas).map((m) => ({ tipo: "musica", chave: `m-${m.faixa.id}`, ...m }));

  const recentes = stories.filter((s) => s.id !== STORY_BOAS_VINDAS_ID && !s.bio && !s.playlist && ativo(s.createdAt, agora));
  const grupos = agruparPorAutor(recentes).slice(0, 8);
  const candidatos = artistasParaConhecer(radio.faixas, seguidos).slice(0, 8);
  const [fotos, perfis] = await Promise.all([
    fotosDePerfis(grupos.filter((g) => !g.isPlatform).map((g) => g.authorId)).catch(() => new Map<string, string>()),
    perfisDeArtistas(candidatos.map((c) => c.artistaId)),
  ]);

  const storiesFeed: ItemVibe[] = grupos.map((g) => ({
    tipo: "story",
    chave: `s-${g.authorId}`,
    autorId: g.authorId,
    autorNome: g.authorName,
    foto: fotos.get(g.authorId) ?? null,
    plataforma: g.isPlatform,
    // Ordem de leitura: do mais antigo ao mais novo (como no visualizador); ficam os mais recentes.
    segmentos: g.stories.slice(-MAX_SEGMENTOS).map((s) => {
      const faixa = s.trackId ? (porId.get(s.trackId) ?? null) : null;
      return { id: s.id, body: s.body, hasImage: s.hasImage, createdAt: s.createdAt, faixa, inicio: faixa ? inicioDoTrecho(s.clipStart, faixa.durationSec) : 0 };
    }),
  }));

  const artistas: ItemVibe[] = candidatos.flatMap((c) => {
    const p = perfis.get(c.artistaId);
    if (p && !p.publico) return [];
    return [{ tipo: "artista" as const, chave: `a-${c.artistaId}`, artistaId: c.artistaId, nome: c.nome, cidade: p?.cidade ?? null, bio: p?.bio ?? null, foto: p?.foto ?? null, capa: p?.capa ?? null, faixa: c.faixa }];
  });

  return misturar({ musica: musicas, story: storiesFeed, artista: artistas, playlist: playlistsDoFeed(radio.todasPlaylists, porId) }, TOTAL_VIBES);
}
