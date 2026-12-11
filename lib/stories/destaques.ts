/**
 * Destaques (#271, item 3): grupos nomeados de stories do Arquivo, mostrados no perfil do autor. Regras puras (testadas);
 * a escrita é só no servidor (service_role), que confere a autoria de cada story.
 */
import type { Story } from "./rules.ts";

export const MAX_TITULO_DESTAQUE = 30;
export const MAX_STORIES_POR_VEZ = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EntradaDestaque = { titulo: string; storyIds: string[] };

/** Valida o pedido de destacar: título de 1 a 30 caracteres e de 1 a 30 stories (ids únicos). */
export function parseDestaque(titulo: unknown, storyIds: unknown): { ok: true; value: EntradaDestaque } | { ok: false; erro: string } {
  const t = typeof titulo === "string" ? titulo.replace(/\s+/g, " ").trim() : "";
  if (t.length < 1 || t.length > MAX_TITULO_DESTAQUE) return { ok: false, erro: `Dê um nome de até ${MAX_TITULO_DESTAQUE} letras.` };
  if (!Array.isArray(storyIds)) return { ok: false, erro: "Escolha pelo menos um story." };
  const ids = [...new Set(storyIds.filter((s): s is string => typeof s === "string" && UUID.test(s)))];
  if (ids.length === 0 || ids.length !== storyIds.length) return { ok: false, erro: "Escolha pelo menos um story." };
  if (ids.length > MAX_STORIES_POR_VEZ) return { ok: false, erro: `Escolha até ${MAX_STORIES_POR_VEZ} stories por vez.` };
  return { ok: true, value: { titulo: t, storyIds: ids } };
}

/** Mesmo nome (sem diferença de maiúsculas e espaços) = mesmo destaque: os stories novos entram nele. */
export const mesmoTitulo = (a: string, b: string) => a.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR") === b.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR");

export type LinhaDestaque = { id: string; title: string; position: number; story_highlight_items: { story_id: string; position: number }[] | null };
export type Destaque = { id: string; titulo: string; stories: Story[] };

/**
 * Monta os destaques na ordem do autor; cada um com os stories que ainda existem e não foram ocultados (o mapa só traz
 * os visíveis). Destaque sem nenhum story visível não aparece.
 */
export function montarDestaques(linhas: LinhaDestaque[], stories: ReadonlyMap<string, Story>): Destaque[] {
  return [...linhas]
    .sort((a, b) => a.position - b.position)
    .map((l) => ({
      id: l.id,
      titulo: l.title,
      stories: [...(l.story_highlight_items ?? [])]
        .sort((a, b) => a.position - b.position)
        .flatMap((i) => stories.get(i.story_id) ?? []),
    }))
    .filter((d) => d.stories.length > 0);
}
