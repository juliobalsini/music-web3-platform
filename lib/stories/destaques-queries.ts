import "server-only";

import { cookies } from "next/headers";

import { dadosDemo, demoAtivo } from "@/lib/radio/demo";
import { createClient } from "@/lib/supabase/server";

import { montarDestaques, type Destaque, type LinhaDestaque } from "./destaques";
import { nomesDe, paraStory } from "./queries";

const COLUNAS = "id,author_id,is_platform,body,image_key,track_id,clip_start,hidden,created_at";

/**
 * Destaques do perfil (leitura pública; a RLS libera o story vencido que está num destaque). Falha → nenhum destaque
 * (o perfil nunca quebra por causa deles). No demo, o destaque "Bastidores" de Clara Sintonia (E2E).
 */
export async function carregarDestaques(autorId: string): Promise<Destaque[]> {
  if (demoAtivo() && !(await cookies()).has("radioon_sem_demo")) {
    const demo = dadosDemo(Date.now());
    const destaque = demo.destaques.find((d) => d.author_id === autorId);
    if (destaque) {
      const stories = new Map(demo.stories.filter((l) => destaque.stories.includes(l.id)).map((l) => [l.id, paraStory(l, demo.nomes)]));
      return montarDestaques([{ id: destaque.id, title: destaque.title, position: 0, story_highlight_items: destaque.stories.map((story_id, position) => ({ story_id, position })) }], stories);
    }
  }
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("story_highlights")
      .select("id,title,position,story_highlight_items(story_id,position)")
      .eq("author_id", autorId)
      .order("position")
      .limit(20);
    if (error || !data || data.length === 0) return [];
    const linhas = data as LinhaDestaque[];
    const ids = [...new Set(linhas.flatMap((l) => (l.story_highlight_items ?? []).map((i) => i.story_id)))];
    if (ids.length === 0) return [];
    const { data: st } = await supabase.from("stories").select(COLUNAS).in("id", ids).eq("hidden", false);
    const nomes = await nomesDe([autorId]);
    const mapa = new Map((st ?? []).map((l) => [l.id as string, paraStory(l as Parameters<typeof paraStory>[0], nomes)]));
    return montarDestaques(linhas, mapa);
  } catch {
    return [];
  }
}

export type DestaqueDoDono = { id: string; titulo: string };

/** Destaques do dono (nomes para "Adicionar a um destaque" e a lista para remover). A RLS já esconde os removidos. */
export async function destaquesDoDono(autorId: string): Promise<DestaqueDoDono[]> {
  try {
    const { data } = await (await createClient()).from("story_highlights").select("id,title,position").eq("author_id", autorId).order("position").limit(20);
    return ((data ?? []) as { id: string; title: string }[]).map((d) => ({ id: d.id, titulo: d.title }));
  } catch {
    return [];
  }
}
