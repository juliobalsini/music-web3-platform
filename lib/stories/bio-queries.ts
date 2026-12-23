import "server-only";

import { cache } from "react";

import { urlFotoPerfil } from "@/lib/perfil/foto";
import { mesclar } from "@/lib/preferencias/rules";
import { PERFIS_DEMO } from "@/lib/radio/demo";
import { rotuloGenero } from "@/lib/radio/generos";
import type { FaixaListada } from "@/lib/radio/rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { IDENTIDADE_VAZIA, identidadeDaLinha, type Identidade } from "@/lib/perfil/identidade";
import { linksDaLinha, type LinkPerfil } from "@/lib/perfil/links";
import { linksDoSobre } from "@/lib/perfil/publico";
import { SOBRE_VAZIO, sobreDaLinha, type Sobre } from "@/lib/perfil/sobre";
import { fotoSegura, storiesDeBio, type PerfilBio } from "./bio";
import type { Story } from "./rules";

type LinhaPerfil = { id: string; display_name: string | null; bio: string | null; avatar_url: string | null; deleted_at: string | null; created_at?: string | null };

async function lerPerfis(ids: string[]): Promise<LinhaPerfil[]> {
  const colunas = "id,display_name,bio,avatar_url,deleted_at,created_at";
  try {
    const { data, error } = await createAdminClient().from("profiles").select(colunas).in("id", ids);
    if (!error) return (data ?? []) as LinhaPerfil[];
  } catch {
    /* sem service_role: tenta com a sessão (perfis são de leitura pública) */
  }
  try {
    const { data, error } = await (await createClient()).from("profiles").select(colunas).in("id", ids);
    if (!error) return (data ?? []) as LinhaPerfil[];
  } catch {
    /* sem banco */
  }
  return [];
}

/** Artistas que ocultaram o story de bio ou deixaram o perfil privado (preferência não é pública: só o servidor lê). */
async function ocultos(ids: string[]): Promise<Set<string>> {
  const r = new Set<string>();
  try {
    const { data } = await createAdminClient().from("user_settings").select("user_id,prefs").in("user_id", ids);
    for (const l of (data ?? []) as { user_id: string; prefs: unknown }[]) {
      const p = mesclar(l.prefs);
      if (!p.storyBio || !p.perfilPublico) r.add(l.user_id);
    }
  } catch {
    /* sem service_role (prévias): ninguém oculto */
  }
  return r;
}

/**
 * Linha `stories` (bio = true) de cada artista, criada pelo servidor quando falta (uma por artista, índice único).
 * Devolve autor → { id, hidden }. Falha (sem service_role, migration ausente) → mapa vazio: bio sem interações.
 */
async function linhasDeBio(ids: string[]): Promise<Map<string, { id: string; hidden: boolean }>> {
  const r = new Map<string, { id: string; hidden: boolean }>();
  if (ids.length === 0) return r;
  try {
    const admin = createAdminClient();
    const ler = async () => {
      const { data, error } = await admin.from("stories").select("id,author_id,hidden").eq("bio", true).in("author_id", ids);
      if (error) throw new Error(error.message);
      for (const l of (data ?? []) as { id: string; author_id: string; hidden: boolean }[]) r.set(l.author_id, { id: l.id, hidden: l.hidden });
    };
    await ler();
    const faltam = ids.filter((id) => !r.has(id));
    if (faltam.length > 0) {
      // Corrida com outra requisição: o índice único recusa a duplicata e a releitura acha a linha criada.
      await admin.from("stories").insert(faltam.map((author_id) => ({ author_id, bio: true })));
      await ler();
    }
  } catch {
    /* sem service_role ou coluna ainda não aplicada */
  }
  return r;
}

/**
 * Stories de bio de todos os artistas com faixas publicadas no catálogo. Derivados a cada leitura (nada é gravado):
 * mudou foto, frase ou faixa mais ouvida → story novo. Falha → lista vazia (a Home nunca quebra por isso).
 */
export const carregarBios = cache(async (faixas: FaixaListada[]): Promise<Story[]> => {
  const ids = [...new Set(faixas.map((f) => f.artistId))];
  if (ids.length === 0) return [];
  const demo = ids.filter((id) => id in PERFIS_DEMO);
  const reais = ids.filter((id) => !(id in PERFIS_DEMO));
  const [linhas, escondidos] = reais.length > 0 ? await Promise.all([lerPerfis(reais), ocultos(reais)]) : [[], new Set<string>()];
  const nomes = new Map(faixas.map((f) => [f.artistId, f.artistName]));
  const perfis: PerfilBio[] = [
    ...linhas
      .filter((l) => !l.deleted_at)
      .map((l) => ({ id: l.id, nome: l.display_name ?? nomes.get(l.id) ?? null, foto: l.avatar_url, bio: l.bio, oculto: escondidos.has(l.id), desde: l.created_at ?? null })),
    ...demo.map((id) => ({ id, nome: nomes.get(id) ?? null, foto: PERFIS_DEMO[id].foto, bio: PERFIS_DEMO[id].bio, oculto: false })),
  ];
  const lista = faixas.map((f) => ({ id: f.id, artistId: f.artistId, genre: f.genre, plays: f.plays, createdAt: f.createdAt }));
  const bios = storiesDeBio(perfis, lista, (g) => rotuloGenero(g) ?? null);
  const linhasBio = await linhasDeBio(bios.map((s) => s.authorId).filter((id) => !(id in PERFIS_DEMO)));
  // Muito denunciado (3 denúncias ocultam a linha): sai do ar como os outros stories.
  return bios
    .filter((s) => !linhasBio.get(s.authorId)?.hidden)
    .map((s) => {
      const ref = linhasBio.get(s.authorId)?.id;
      return ref && s.bio ? { ...s, bio: { ...s.bio, ref } } : s;
    });
});

/** Story de bio pelo uuid da linha (página e cartão de compartilhar), com o id trocado pelo uuid. */
export async function storyDeBioPorRef(ref: string, faixas: FaixaListada[]): Promise<Story | null> {
  const s = (await carregarBios(faixas)).find((b) => b.bio?.ref === ref);
  return s ? { ...s, id: ref } : null;
}

/** Fotos públicas (validadas por `fotoSegura`) de alguns perfis, para listas curtas. Falha → mapa vazio. */
export async function fotosDePerfis(ids: string[]): Promise<Map<string, string>> {
  const r = new Map<string, string>();
  const reais = ids.filter((id) => !(id in PERFIS_DEMO));
  for (const id of ids) {
    const f = id in PERFIS_DEMO ? PERFIS_DEMO[id].foto : null;
    if (f) r.set(id, f);
  }
  if (reais.length > 0) {
    for (const l of await lerPerfis(reais)) {
      const f = l.deleted_at ? null : fotoSegura(l.avatar_url);
      if (f) r.set(l.id, f);
    }
  }
  return r;
}

/** Nome e foto de perfis (demo ou banco), sem contas excluídas (#404, carrossel do menu). Falha → mapa vazio. */
export async function perfisResumidos(ids: string[], nomesDemo: Record<string, string> = {}): Promise<Map<string, { nome: string; foto: string | null }>> {
  const r = new Map<string, { nome: string; foto: string | null }>();
  for (const id of ids) if (id in nomesDemo) r.set(id, { nome: nomesDemo[id], foto: PERFIS_DEMO[id]?.foto ?? null });
  const reais = ids.filter((id) => !r.has(id));
  if (reais.length > 0) {
    for (const l of await lerPerfis(reais).catch(() => [])) {
      if (l.deleted_at) continue;
      r.set(l.id, { nome: l.display_name?.trim() || "Perfil", foto: fotoSegura(l.avatar_url) });
    }
  }
  return r;
}

/** Frase da bio pública de um perfil (demo ou banco). Falha → null. */
export async function bioDePerfil(id: string): Promise<string | null> {
  if (id in PERFIS_DEMO) return PERFIS_DEMO[id].bio;
  const [l] = await lerPerfis([id]).catch(() => []);
  return l && !l.deleted_at ? (l.bio?.trim() || null) : null;
}

/** Sobre do artista (#274). Consulta própria: se a migration ainda não foi aplicada, devolve vazio sem quebrar o perfil. */
export async function sobreDePerfil(id: string): Promise<Sobre> {
  const colunas = "sobre,cidade,pais,link_instagram,link_youtube,link_spotify,link_site";
  try {
    const { data, error } = await createAdminClient().from("profiles").select(colunas).eq("id", id).maybeSingle();
    if (!error) return sobreDaLinha(data as Record<string, unknown> | null);
  } catch {
    /* sem service_role */
  }
  try {
    const { data, error } = await (await createClient()).from("profiles").select(colunas).eq("id", id).maybeSingle();
    if (!error) return sobreDaLinha(data as Record<string, unknown> | null);
  } catch {
    /* sem banco */
  }
  return SOBRE_VAZIO;
}

/**
 * Links do perfil (#405, fatia 3): a lista ordenada de `profiles.links`. Coluna nula (nunca editada), sem a migration
 * aplicada ou sem banco: recua para os 4 campos antigos do Sobre (a primeira edição grava a lista nova).
 */
export async function linksDePerfil(id: string, sobre: Sobre): Promise<LinkPerfil[]> {
  try {
    const { data, error } = await createAdminClient().from("profiles").select("links").eq("id", id).maybeSingle();
    const valor = (data as { links?: unknown } | null)?.links;
    // Nula: o dono ainda não editou os links no perfil novo; valem os 4 campos antigos.
    if (!error && valor != null) return linksDaLinha(valor);
  } catch {
    /* sem service_role */
  }
  return linksDoSobre(sobre);
}

/** Identidade do artista (#323). Consulta própria: sem a migration aplicada, devolve vazio sem quebrar o perfil. */
export async function identidadeDePerfil(id: string): Promise<Identidade> {
  if (id in PERFIS_DEMO) return { ...IDENTIDADE_VAZIA, moods: PERFIS_DEMO[id].moods ?? [], soaComo: PERFIS_DEMO[id].soaComo ?? [] };
  const colunas = "moods,soa_como,ouca_primeiro";
  try {
    const { data, error } = await createAdminClient().from("profiles").select(colunas).eq("id", id).maybeSingle();
    if (!error) return identidadeDaLinha(data as Record<string, unknown> | null);
  } catch {
    /* sem service_role */
  }
  try {
    const { data, error } = await (await createClient()).from("profiles").select(colunas).eq("id", id).maybeSingle();
    if (!error) return identidadeDaLinha(data as Record<string, unknown> | null);
  } catch {
    /* sem banco */
  }
  return IDENTIDADE_VAZIA;
}

/** Capa do perfil (#460): URL relativa da rota (a mesma da foto própria) ou null. Sem a migration/banco → null. */
export async function capaDePerfil(id: string): Promise<string | null> {
  if (id in PERFIS_DEMO) return null;
  try {
    const { data, error } = await createAdminClient().from("profiles").select("capa_key").eq("id", id).maybeSingle();
    const key = (data as { capa_key?: unknown } | null)?.capa_key;
    return !error && typeof key === "string" ? urlFotoPerfil(id, key) : null;
  } catch {
    return null;
  }
}
