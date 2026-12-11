"use server";

import { revalidatePath } from "next/cache";

import { perfilDemoAtivo } from "@/lib/perfil/dados";
import { getSessionRole } from "@/lib/session";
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

    const { data: existentes } = await admin.from("story_highlights").select("id,title,position").eq("author_id", sessao.userId).order("position").limit(50);
    let destaqueId = (existentes ?? []).find((d) => mesmoTitulo(d.title as string, nome))?.id as string | undefined;
    if (!destaqueId) {
      const position = (existentes ?? []).reduce((m, d) => Math.max(m, (d.position as number) + 1), 0);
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
