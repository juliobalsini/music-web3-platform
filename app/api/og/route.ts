import { conteudoOg } from "@/lib/compartilhar/og-servidor";
import { ALVOS_OG, chaveOgDe, OG_MAX_BYTES, type AlvoOg } from "@/lib/compartilhar/og";
import { isUuid } from "@/lib/playlists/rules";
import { getSessionRole } from "@/lib/session";
import { isStorageConfigured, objetoExiste, signUpload } from "@/lib/storage/client";
import { createAdminClient } from "@/lib/supabase/admin";

const noStore = { "Cache-Control": "no-store" };
const erro = (error: string, status: number) => Response.json({ error }, { status, headers: noStore });

type Corpo = { alvo: AlvoOg; id: string; size?: unknown; chave?: unknown };

async function ler(request: Request): Promise<Corpo | null> {
  const b = (await request.json().catch(() => null)) as { alvo?: unknown; id?: unknown; size?: unknown; chave?: unknown } | null;
  if (!b || !(ALVOS_OG as readonly unknown[]).includes(b.alvo) || typeof b.id !== "string" || !isUuid(b.id)) return null;
  return { alvo: b.alvo as AlvoOg, id: b.id, size: b.size, chave: b.chave };
}

/**
 * Cartão player por conteúdo (#341, fatia 2). Só o dono, com conta.
 * POST {alvo,id}       → {atual:true} se a og:image já é a do conteúdo atual; senão {dados} para o navegador desenhar.
 * POST {alvo,id,size}  → {url, chave}: URL assinada (10 min) para enviar o JPEG (image/jpeg, ≤ 300 KB) direto ao bucket.
 */
export async function POST(request: Request) {
  if (!isStorageConfigured()) return erro("armazenamento indisponível", 503);
  const sessao = await getSessionRole();
  if (!sessao) return erro("login necessário", 401);
  const corpo = await ler(request);
  if (!corpo) return erro("pedido inválido", 400);
  const c = await conteudoOg(sessao.supabase, sessao.userId, corpo.alvo, corpo.id);
  if (!c) return erro("item não encontrado", 404);
  if (c.atual === c.chave) return Response.json({ atual: true }, { headers: noStore });
  if (corpo.size === undefined) return Response.json({ dados: c.dados }, { headers: noStore });
  const size = corpo.size;
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0 || size > OG_MAX_BYTES) return erro("cartão vazio ou maior que 300 KB", 400);
  return Response.json({ url: await signUpload(c.chave, "image/jpeg", size), chave: c.chave }, { headers: noStore });
}

/** PUT {alvo,id,chave}: confirma o envio; a chave tem de ser a do conteúdo atual e existir no bucket. */
export async function PUT(request: Request) {
  if (!isStorageConfigured()) return erro("armazenamento indisponível", 503);
  const sessao = await getSessionRole();
  if (!sessao) return erro("login necessário", 401);
  const corpo = await ler(request);
  if (!corpo || typeof corpo.chave !== "string" || !chaveOgDe(corpo.chave, sessao.userId, corpo.alvo, corpo.id)) return erro("pedido inválido", 400);
  const c = await conteudoOg(sessao.supabase, sessao.userId, corpo.alvo, corpo.id);
  if (!c) return erro("item não encontrado", 404);
  if (c.chave !== corpo.chave) return erro("conteúdo mudou; gere o cartão de novo", 409);
  if (!(await objetoExiste(c.chave))) return erro("cartão não enviado", 409);
  // tracks não tem grant de update para authenticated: grava pelo servidor, preso ao dono.
  const tabela = corpo.alvo === "faixa" ? "tracks" : "playlists";
  const dono = corpo.alvo === "faixa" ? "artist_id" : "curator_id";
  const { error } = await createAdminClient().from(tabela).update({ og_path: c.chave }).eq("id", corpo.id).eq(dono, sessao.userId);
  if (error) return erro("não foi possível salvar o cartão", 500);
  return Response.json({ ok: true }, { headers: noStore });
}
