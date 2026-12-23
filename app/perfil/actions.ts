"use server";

import { revalidatePath } from "next/cache";

import { chaveFotoValida } from "@/lib/perfil/foto";
import { isStorageConfigured, objetoExiste } from "@/lib/storage/client";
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

/**
 * "Ouça primeiro" por toque (#459): o artista escolhe uma das próprias faixas publicadas (ou `null` volta à mais tocada).
 * Valida no servidor que a faixa é do dono e está publicada.
 */
export async function definirOucaPrimeiro(faixaId: string | null): Promise<ResultadoEdicao> {
  const s = await getSessionRole().catch(() => null);
  if (!s) return (await perfilDemoAtivo()) ? { ok: true } : { ok: false, erro: "Entre na sua conta para continuar." };
  if (s.role !== "artist") return { ok: false, erro: "Só perfis de artista têm “Ouça primeiro”." };
  try {
    const admin = createAdminClient();
    if (faixaId !== null) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(faixaId)) return { ok: false, erro: "Faixa inválida." };
      const { data } = await admin.from("tracks").select("id").eq("id", faixaId).eq("artist_id", s.userId).eq("status", "published").maybeSingle();
      if (!data) return { ok: false, erro: "Escolha uma faixa publicada sua." };
    }
    const { error } = await admin.from("profiles").update({ ouca_primeiro: faixaId?.toLowerCase() ?? null }).eq("id", s.userId);
    if (error) return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  } catch {
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }
  catalogoMudou();
  revalidatePath(`/perfil/${s.userId}`);
  return { ok: true };
}

/**
 * Capa do perfil (#460): chave em covers/<conta>/ enviada pelo navegador (mesma rota de envio da foto), ou `null` para
 * voltar ao topo com a foto ampliada. Confere no servidor que a chave é da conta e que o arquivo chegou ao bucket.
 */
export async function definirCapaPerfil(key: string | null): Promise<ResultadoEdicao> {
  const s = await getSessionRole().catch(() => null);
  if (!s) return (await perfilDemoAtivo()) ? { ok: true } : { ok: false, erro: "Entre na sua conta para continuar." };
  if (key !== null) {
    if (!chaveFotoValida(key, s.userId)) return { ok: false, erro: "Imagem inválida." };
    if (!isStorageConfigured()) return { ok: false, erro: "Envio de imagens indisponível agora." };
    if (!(await objetoExiste(key).catch(() => false))) return { ok: false, erro: "A imagem não chegou. Tente de novo." };
  }
  try {
    const { error } = await createAdminClient().from("profiles").update({ capa_key: key }).eq("id", s.userId);
    if (error) return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  } catch {
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }
  revalidatePath(`/perfil/${s.userId}`);
  return { ok: true };
}
