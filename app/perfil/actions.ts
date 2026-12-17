"use server";

import { revalidatePath } from "next/cache";

import { validarCampo, type CampoPerfil } from "@/lib/perfil/edicao";
import { perfilDemoAtivo } from "@/lib/perfil/dados";
import { catalogoMudou } from "@/lib/radio/cache-catalogo";
import { getSessionRole } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

export type ResultadoEdicao = { ok: true } | { ok: false; erro: string };

/**
 * Edição no próprio perfil (#405, fatia 3): um campo por vez, salvo ao sair dele. Valida no servidor e grava só na
 * conta da sessão (service_role: o cliente só tem grant em display_name). Demonstração (E2E, fora de produção): nada
 * é gravado.
 */
export async function salvarCampoPerfil(campo: CampoPerfil, valor: unknown): Promise<ResultadoEdicao> {
  const v = validarCampo(campo, valor);
  if (!v.ok) return v;
  const s = await getSessionRole().catch(() => null);
  if (!s) return (await perfilDemoAtivo()) ? { ok: true } : { ok: false, erro: "Entre na sua conta para continuar." };
  try {
    const { error } = await createAdminClient().from("profiles").update(v.gravar).eq("id", s.userId);
    if (error) return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  } catch {
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }
  if (campo === "nome") {
    catalogoMudou();
    revalidatePath("/", "layout");
  } else revalidatePath(`/perfil/${s.userId}`);
  return { ok: true };
}
