"use server";

import { revalidatePath } from "next/cache";

import { perfilDemoAtivo } from "@/lib/perfil/dados";
import { getSessionRole } from "@/lib/session";
import { isUuid } from "@/lib/playlists/rules";
import { mesmoTitulo, parseDestaque } from "@/lib/stories/destaques";
import { createAdminClient } from "@/lib/supabase/admin";

export type Resultado = { ok: true } | { ok: false; erro: string };

/**
 * Destaques (#271, item 3): põe stories do próprio Arquivo num destaque (cria o destaque se o nome é novo; mesmo nome =
 * mesmo destaque). Escrita só aqui, com service_role, depois de conferir que todos os stories são do autor. Sem DELETE.
 */
export async function destacarStories(titulo: string, storyIds: string[]): Promise<Resultado> {
  const entrada = parseDestaque(titulo, storyIds);
  if (!entrada.ok) return entrada;
  if (await perfilDemoAtivo()) return { ok: true }; // E2E: demonstração, nada é gravado.
  const sessao = await getSessionRole();
  if (!sessao) return { ok: false, erro: "Entre na sua conta para criar destaques." };
  const { titulo: nome, storyIds: ids } = entrada.value;
  try {
    const admin = createAdminClient();
    const { data: meus } = await admin.from("stories").select("id").in("id", ids).eq("author_id", sessao.userId).eq("hidden", false);
    if ((meus ?? []).length !== ids.length) return { ok: false, erro: "Escolha só stories seus." };

    const lerExistentes = (colunas: string) => admin.from("story_highlights").select(colunas).eq("author_id", sessao.userId).order("position").limit(50);
    // Antes da migration 20261214000000 a coluna hidden_at não existe: lê sem ela.
    const lidos = await lerExistentes("id,title,position,hidden_at");
    const existentes = (lidos.error ? (await lerExistentes("id,title,position")).data : lidos.data) as { id: string; title: string; position: number; hidden_at?: string | null }[] | null;
    // Removido não é reaproveitado: o mesmo nome cria um destaque novo, sem os stories antigos.
    let destaqueId = (existentes ?? []).find((d) => !d.hidden_at && mesmoTitulo(d.title, nome))?.id;
    if (!destaqueId) {
      const position = (existentes ?? []).reduce((m, d) => Math.max(m, d.position + 1), 0);
      const { data: novo, error } = await admin.from("story_highlights").insert({ author_id: sessao.userId, title: nome, position }).select("id").single();
      if (error || !novo) return { ok: false, erro: "Não foi possível criar o destaque agora." };
      destaqueId = novo.id as string;
    }
    const { count } = await admin.from("story_highlight_items").select("story_id", { count: "exact", head: true }).eq("highlight_id", destaqueId);
    const base = count ?? 0;
    const { error } = await admin
      .from("story_highlight_items")
      .upsert(ids.map((story_id, i) => ({ highlight_id: destaqueId, story_id, position: base + i })), { onConflict: "highlight_id,story_id", ignoreDuplicates: true });
    if (error) return { ok: false, erro: "Não foi possível salvar o destaque agora." };
  } catch {
    return { ok: false, erro: "Não foi possível salvar o destaque agora." };
  }
  revalidatePath("/minha-radio");
  revalidatePath(`/perfil/${sessao.userId}`);
  return { ok: true };
}

/**
 * Remover destaque (Sprint 2026-51, item 5): o dono tira o destaque do perfil. Sem DELETE: service_role marca `hidden_at`
 * só no destaque do próprio autor; a RLS esconde o destaque e os stories vencidos voltam a ficar só no Arquivo.
 */
export async function removerDestaque(id: string): Promise<Resultado> {
  if (!isUuid(id)) return { ok: false, erro: "Destaque não encontrado." };
  if (await perfilDemoAtivo()) return { ok: true }; // E2E: demonstração, nada é gravado.
  const sessao = await getSessionRole();
  if (!sessao) return { ok: false, erro: "Entre na sua conta para mexer nos destaques." };
  try {
    const { data, error } = await createAdminClient()
      .from("story_highlights")
      .update({ hidden_at: new Date().toISOString() })
      .eq("id", id)
      .eq("author_id", sessao.userId)
      .is("hidden_at", null)
      .select("id");
    if (error) return { ok: false, erro: "Não foi possível remover o destaque agora." };
    if ((data ?? []).length === 0) return { ok: false, erro: "Destaque não encontrado." };
  } catch {
    return { ok: false, erro: "Não foi possível remover o destaque agora." };
  }
  revalidatePath("/minha-radio");
  revalidatePath(`/perfil/${sessao.userId}`);
  return { ok: true };
}
