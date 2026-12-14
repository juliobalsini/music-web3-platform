"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isUuid, MIN_FAIXAS_PUBLICAR, parseCreateKey, parseCuradoria, parseDescricao, parseTitle, podePublicar, rascunhoVazio, tituloPadrao } from "@/lib/playlists/rules";
import { loginPath } from "@/lib/auth/roles";
import { apagarEnvio } from "@/lib/envios/apagar";
import { chaveCapaValida } from "@/lib/playlists/capa";
import { semanaIso } from "@/lib/playlists/tema";
import { isStorageConfigured, objetoExiste } from "@/lib/storage/client";
import { catalogoMudou } from "@/lib/radio/cache-catalogo";
import { demoEditorLigado, editorDemo, PLAYLIST_DEMO_VAZIA } from "@/lib/playlists/demo-editor";
import { getSessionRole } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

async function conta() {
  const s = await getSessionRole();
  if (!s) redirect(loginPath("/playlist/nova"));
  return s;
}

export type Resultado = { ok: true } | { ok: false; erro: string };

/**
 * Cria (ou reaproveita) o rascunho privado. Idempotente: a mesma `chave` nunca gera duas playlists
 * (índice único por conta); toque repetido cai no rascunho já criado.
 */
export async function criarRascunho(chave: string): Promise<{ ok: true; id: string } | { ok: false; erro: string }> {
  if (await demoEditorLigado()) return { ok: true, id: PLAYLIST_DEMO_VAZIA }; // E2E: nada é gravado.
  const { supabase, userId } = await conta();
  const key = parseCreateKey(chave);
  if (!key) return { ok: false, erro: "Chave inválida." };
  const { data: existente } = await supabase.from("playlists").select("id").eq("curator_id", userId).eq("create_key", key).maybeSingle();
  if (existente) return { ok: true, id: existente.id };
  // Reabre o rascunho vazio que já existe em vez de criar outro (toques antigos deixavam vários soltos).
  const { data: privadas } = await supabase
    .from("playlists")
    .select("id,title,description,cover_path,is_public,playlist_tracks(count)")
    .eq("curator_id", userId)
    .eq("is_public", false)
    .order("created_at", { ascending: false })
    .limit(30);
  const vazio = (privadas ?? []).find((p) => rascunhoVazio({ ...p, faixas: (p.playlist_tracks as unknown as { count: number }[])[0]?.count ?? 0 }));
  if (vazio) return { ok: true, id: vazio.id };
  const { count } = await supabase.from("playlists").select("id", { count: "exact", head: true }).eq("curator_id", userId);
  const { data, error } = await supabase
    .from("playlists")
    .insert({ curator_id: userId, title: tituloPadrao(count ?? 0), is_public: false, create_key: key })
    .select("id")
    .single();
  if (error || !data) {
    // Corrida entre dois toques: o índice único barrou o segundo; reaproveita o primeiro.
    const { data: de } = await supabase.from("playlists").select("id").eq("curator_id", userId).eq("create_key", key).maybeSingle();
    if (de) return { ok: true, id: de.id };
    console.error("criarRascunho: insert falhou", error?.code ?? "sem-codigo");
    return { ok: false, erro: "Não foi possível criar agora. Tente de novo." };
  }
  return { ok: true, id: data.id };
}

/** Salvamento automático de título e descrição (RLS: só o dono altera). */
export async function salvarDetalhes(id: string, titulo: string, descricao: string): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const { supabase, userId } = await conta();
  const title = parseTitle(titulo);
  const description = parseDescricao(descricao);
  if (!isUuid(id) || !title || description === undefined) return { ok: false, erro: "Confira o título e a descrição." };
  const { error } = await supabase.from("playlists").update({ title, description }).eq("id", id).eq("curator_id", userId);
  if (error) return { ok: false, erro: "Não foi possível salvar agora." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  return { ok: true };
}

async function donoDe(id: string) {
  const { supabase, userId } = await conta();
  if (!isUuid(id)) return null;
  const { data } = await supabase.from("playlists").select("id,is_public").eq("id", id).eq("curator_id", userId).maybeSingle();
  return data ? { supabase, userId, publica: !!data.is_public } : null;
}

export async function adicionarFaixaA(id: string, trackId: string): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  if (!d || !isUuid(trackId)) return { ok: false, erro: "Playlist não encontrada." };
  const { data: ultima } = await d.supabase.from("playlist_tracks").select("position").eq("playlist_id", id).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await d.supabase.from("playlist_tracks").insert({ playlist_id: id, track_id: trackId, position: (ultima?.position ?? -1) + 1 });
  // 23505 = já está na playlist: tratar como sucesso (toque repetido).
  if (error && error.code !== "23505") return { ok: false, erro: "Não foi possível adicionar." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  return { ok: true };
}

export async function removerFaixaDe(id: string, trackId: string): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  if (!d || !isUuid(trackId)) return { ok: false, erro: "Playlist não encontrada." };
  const { error } = await d.supabase.from("playlist_tracks").delete().eq("playlist_id", id).eq("track_id", trackId);
  if (error) return { ok: false, erro: "Não foi possível remover." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  return { ok: true };
}

/** Reordena: recebe a ordem final de ids. Posições são regravadas por RLS (o dono tem UPDATE em `position`). */
export async function reordenarFaixas(id: string, ordem: string[]): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  if (!d || !ordem.every(isUuid)) return { ok: false, erro: "Playlist não encontrada." };
  const { data } = await d.supabase.from("playlist_tracks").select("track_id,position").eq("playlist_id", id);
  const atuais = new Set((data ?? []).map((r) => r.track_id as string));
  if (ordem.length !== atuais.size || !ordem.every((t) => atuais.has(t))) return { ok: false, erro: "Lista desatualizada." };
  // A unicidade (playlist_id, position) é adiada até o fim da transação, mas cada update é uma instrução:
  // passa por posições altas livres e depois grava as finais.
  const base = Math.max(-1, ...(data ?? []).map((r) => r.position as number)) + 1;
  for (let i = 0; i < ordem.length; i++) {
    const { error } = await d.supabase.from("playlist_tracks").update({ position: base + i }).eq("playlist_id", id).eq("track_id", ordem[i]);
    if (error) return { ok: false, erro: "Não foi possível reordenar." };
  }
  for (let i = 0; i < ordem.length; i++) {
    const { error } = await d.supabase.from("playlist_tracks").update({ position: i }).eq("playlist_id", id).eq("track_id", ordem[i]);
    if (error) return { ok: false, erro: "Não foi possível reordenar." };
  }
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  return { ok: true };
}

/**
 * Curadoria da faixa (nota, destaque, ocultar). O usuário só tem UPDATE em `position` (grants), então grava com
 * service_role — só depois de o RLS do cliente do usuário confirmar que a playlist é dele (mesma regra de /curador).
 */
export async function curarFaixa(id: string, trackId: string, mudanca: unknown): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  const m = parseCuradoria(mudanca);
  if (!d || !isUuid(trackId)) return { ok: false, erro: "Playlist não encontrada." };
  if (!m) return { ok: false, erro: "Confira a nota (até 280 caracteres)." };
  const { data, error } = await createAdminClient().from("playlist_tracks").update(m).eq("playlist_id", id).eq("track_id", trackId).select("track_id");
  if (error || !data?.length) return { ok: false, erro: "Não foi possível salvar." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  revalidatePath("/");
  revalidatePath("/explorar");
  return { ok: true };
}

/**
 * Capa própria (chave em covers/<conta>/, enviada pelo navegador) ou `null` para voltar ao mosaico automático.
 * Confere com 1 HEAD que o arquivo chegou ao bucket antes de gravar (nunca aponta para capa inexistente).
 */
export async function definirCapa(id: string, key: string | null): Promise<Resultado> {
  const d = await donoDe(id);
  if (!d) return { ok: false, erro: "Playlist não encontrada." };
  if (key !== null) {
    if (!chaveCapaValida(key, d.userId)) return { ok: false, erro: "Capa inválida." };
    if (!isStorageConfigured()) return { ok: false, erro: "Envio de imagens indisponível agora." };
    const existe = await objetoExiste(key).catch(() => false);
    if (!existe) return { ok: false, erro: "A imagem não chegou. Tente de novo." };
  }
  const { error } = await d.supabase.from("playlists").update({ cover_path: key }).eq("id", id).eq("curator_id", d.userId);
  if (error) return { ok: false, erro: "Não foi possível trocar a capa." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  revalidatePath("/biblioteca");
  return { ok: true };
}

export async function publicar(id: string): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: false, erro: "Demonstração: a playlist não é publicada." };
  const d = await donoDe(id);
  if (!d) return { ok: false, erro: "Playlist não encontrada." };
  const { count } = await d.supabase.from("playlist_tracks").select("track_id", { count: "exact", head: true }).eq("playlist_id", id);
  if (!podePublicar(count ?? 0)) return { ok: false, erro: `Adicione pelo menos ${MIN_FAIXAS_PUBLICAR} faixas para publicar.` };
  const { error } = await d.supabase.from("playlists").update({ is_public: true, published_at: new Date().toISOString() }).eq("id", id).eq("curator_id", d.userId);
  if (error) return { ok: false, erro: "Não foi possível publicar." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  revalidatePath("/");
  revalidatePath("/explorar");
  revalidatePath("/biblioteca");
  return { ok: true };
}

/**
 * Marca (ou desmarca) a playlist com o Tema da semana. A semana vem do relógio do servidor; o trigger do banco
 * recusa qualquer outra (ninguém marca uma semana passada). Desmarcar só limpa a marca desta semana.
 */
export async function marcarTema(id: string, marcar: boolean): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  if (!d || typeof marcar !== "boolean") return { ok: false, erro: "Playlist não encontrada." };
  const semana = semanaIso(Date.now());
  let q = d.supabase.from("playlists").update({ tema_semana: marcar ? semana : null }).eq("id", id).eq("curator_id", d.userId);
  if (!marcar) q = q.eq("tema_semana", semana);
  const { error } = await q;
  if (error) return { ok: false, erro: "Não foi possível marcar o tema agora." };
  catalogoMudou();
  revalidatePath(`/playlist/${id}`);
  revalidatePath("/");
  revalidatePath("/explorar");
  return { ok: true };
}

/**
 * Arquivar (#271): a playlist some do público (RLS restritiva em `archived_at`) e só o dono a vê em Arquivados;
 * republicar limpa a marca. Reversível, sem DELETE.
 */
export async function arquivarPlaylist(id: string, arquivar: boolean): Promise<Resultado> {
  if (await editorDemo(id)) return { ok: true }; // E2E: demonstração, nada é gravado.
  const d = await donoDe(id);
  if (!d || typeof arquivar !== "boolean") return { ok: false, erro: "Playlist não encontrada." };
  const { error } = await d.supabase
    .from("playlists")
    .update({ archived_at: arquivar ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("curator_id", d.userId);
  if (error) return { ok: false, erro: arquivar ? "Não foi possível tirar do perfil agora." : "Não foi possível republicar agora." };
  catalogoMudou();
  for (const rota of ["/", "/explorar", "/biblioteca", "/minha-radio", `/playlist/${id}`, `/perfil/${d.userId}`]) revalidatePath(rota);
  return { ok: true };
}

/** Apagar lógico (sem DELETE): some para todos na hora; o dono desfaz em Meus envios por 30 dias. */
export async function apagarPlaylist(id: string) {
  const d = await donoDe(id);
  if (!d) redirect("/biblioteca");
  const r = await apagarEnvio(d.userId, "playlist", id).catch(() => null);
  catalogoMudou();
  revalidatePath("/");
  revalidatePath("/biblioteca");
  revalidatePath("/meus-envios");
  revalidatePath("/explorar");
  revalidatePath("/minha-radio");
  revalidatePath(`/playlist/${id}`);
  redirect(r?.ok ? `/meus-envios?apagado=playlist.${id}` : "/meus-envios");
}

/** Salvar/Remover dos salvos (só conta; anônimo é barrado por RLS restritiva). */
export async function alternarSalvar(id: string): Promise<Resultado & { salva?: boolean }> {
  const { supabase, userId } = await conta();
  if (!isUuid(id)) return { ok: false, erro: "Playlist não encontrada." };
  const { data: ja } = await supabase.from("playlist_saves").select("playlist_id").eq("playlist_id", id).eq("user_id", userId).maybeSingle();
  if (ja) {
    const { error } = await supabase.from("playlist_saves").delete().eq("playlist_id", id).eq("user_id", userId);
    return error ? { ok: false, erro: "Não foi possível remover." } : { ok: true, salva: false };
  }
  const { error } = await supabase.from("playlist_saves").insert({ playlist_id: id, user_id: userId });
  return error ? { ok: false, erro: "Não foi possível salvar." } : { ok: true, salva: true };
}
