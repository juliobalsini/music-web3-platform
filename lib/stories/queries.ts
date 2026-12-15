import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

import { dadosDemo, demoAtivo } from "@/lib/radio/demo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { PLATAFORMA_ID, PLATAFORMA_NOME, STORY_BOAS_VINDAS_ID, TEXTO_BOAS_VINDAS } from "@/lib/radio/home";

import { interativoDoBanco } from "./interativos";
import { ativo, type Story } from "./rules";

type Linha = {
  id: string; author_id: string; is_platform: boolean; body: string | null; image_key: string | null;
  track_id: string | null; clip_start: number | null; hidden: boolean; created_at: string; interativo?: unknown;
};

export const COLUNAS_STORY = "id,author_id,is_platform,body,image_key,track_id,clip_start,hidden,created_at";
/** Com a enquete/contagem (#387); antes da migration 20261215010000 a coluna não existe e a leitura cai para a base. */
export const COLUNAS_STORY_INTERATIVO = `${COLUNAS_STORY},interativo`;

/** Tenta com `interativo`; se a coluna ainda não existe (ou a consulta falha), repete sem ela. */
export async function comInterativo<T>(consulta: (colunas: string) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const r = await consulta(COLUNAS_STORY_INTERATIVO);
  return r.error ? consulta(COLUNAS_STORY) : r;
}

export function paraStory(l: Linha, nomes: Map<string, string>): Story {
  return {
    id: l.id,
    authorId: l.author_id,
    authorName: l.is_platform ? "radioOn" : (nomes.get(l.author_id) ?? "Artista"),
    isPlatform: l.is_platform,
    body: l.body,
    hasImage: !!l.image_key,
    trackId: l.track_id,
    clipStart: l.clip_start,
    createdAt: l.created_at,
    ...(l.interativo ? { interativo: interativoDoBanco(l.interativo) } : {}),
  };
}

export async function nomesDe(ids: string[]): Promise<Map<string, string>> {
  const nomes = new Map<string, string>();
  if (ids.length === 0) return nomes;
  try {
    const { data } = await createAdminClient().from("profiles").select("id,display_name").in("id", ids);
    for (const p of (data ?? []) as { id: string; display_name: string | null }[]) if (p.display_name) nomes.set(p.id, p.display_name);
  } catch {
    try {
      const { data } = await (await createClient()).from("profiles").select("id,display_name").in("id", ids);
      for (const p of (data ?? []) as { id: string; display_name: string | null }[]) if (p.display_name) nomes.set(p.id, p.display_name);
    } catch {
      /* sem nomes */
    }
  }
  return nomes;
}

/**
 * Stories públicos (não ocultos), mais recentes primeiro. A RLS já esconde os vencidos (> 24 h) de quem não é o autor;
 * o autor recebe também os próprios arquivados. Falha ou tabela ausente → lista vazia: a Rádio nunca quebra por causa de stories.
 */
export const carregarStories = cache(async (): Promise<Story[]> => {
  await connection();
  let linhas: Linha[] = [];
  try {
    const supabase = await createClient();
    const { data, error } = await comInterativo((colunas) => supabase.from("stories").select(colunas).eq("hidden", false).is("bio", null).order("created_at", { ascending: false }).limit(200));
    if (error) console.error("[stories]", error.message);
    else linhas = (data ?? []) as unknown as Linha[];
  } catch {
    /* sem banco */
  }
  const semDemo = (await cookies()).has("radioon_sem_demo");
  const demo = demoAtivo() && !semDemo ? dadosDemo(Date.now()) : null;
  // O demo não passa pela RLS: emula a policy de 24 h (vencido só para o autor; o demo não tem dono), #271.
  const agoraDemo = Date.now();
  const todas = [...linhas, ...(demo?.stories ?? []).filter((l) => l.is_platform || ativo(l.created_at, agoraDemo))];
  const nomes = await nomesDe([...new Set(todas.filter((l) => !l.is_platform).map((l) => l.author_id))].filter((id) => !demo?.nomes.has(id)));
  for (const [k, v] of demo?.nomes ?? []) nomes.set(k, v);
  // Story fixo de boas-vindas do perfil oficial radioOn: virtual, sempre ativo (nunca vira arquivo).
  const boasVindas: Story = {
    id: STORY_BOAS_VINDAS_ID, authorId: PLATAFORMA_ID, authorName: PLATAFORMA_NOME, isPlatform: true, body: TEXTO_BOAS_VINDAS,
    hasImage: false, trackId: null, clipStart: null, createdAt: new Date().toISOString(),
  };
  return [boasVindas, ...todas.map((l) => paraStory(l, nomes))].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});
