import type { SupabaseClient } from "@supabase/supabase-js";

import { isUuid } from "@/lib/playlists/rules";
import { getSessaoAny } from "@/lib/session";
import { interativoDoBanco, opcaoValida } from "@/lib/stories/interativos";
import { sessaoOuAnonima } from "@/lib/stories/sessao";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const noStore = { "Cache-Control": "no-store" };

/**
 * Enquete do story (#387): o story é lido com o cliente de quem pede (a RLS decide se ele pode vê-lo); votos e contagens
 * passam pelo servidor (service_role). Um voto por pessoa (conta ou sessão anônima), sem troca depois de votar.
 */
async function storyComEnquete(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from("stories").select("author_id,interativo").eq("id", id).eq("hidden", false).maybeSingle();
  const row = data as { author_id: string; interativo: unknown } | null;
  return row && interativoDoBanco(row.interativo)?.tipo === "enquete" ? row : null;
}

async function resultado(admin: SupabaseClient, id: string, userId: string | null, autorId: string) {
  const contar = (opcao: 0 | 1) => admin.from("story_enquete_votos").select("user_id", { count: "exact", head: true }).eq("story_id", id).eq("opcao", opcao);
  const [a, b, meu] = await Promise.all([
    contar(0),
    contar(1),
    userId ? admin.from("story_enquete_votos").select("opcao").eq("story_id", id).eq("user_id", userId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const opcao = (meu.data as { opcao: number } | null)?.opcao;
  return { votos: [a.count ?? 0, b.count ?? 0] as [number, number], meu: opcao === 0 || opcao === 1 ? opcao : null, dono: userId === autorId };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "story inválido" }, { status: 400, headers: noStore });
  try {
    const s = await getSessaoAny();
    const story = await storyComEnquete(s?.supabase ?? (await createClient()), id);
    if (!story) return Response.json({ error: "enquete não encontrada" }, { status: 404, headers: noStore });
    return Response.json(await resultado(createAdminClient(), id, s?.userId ?? null, story.author_id), { headers: noStore });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503, headers: noStore });
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "story inválido" }, { status: 400, headers: noStore });
  const corpo = (await req.json().catch(() => null)) as { opcao?: unknown } | null;
  if (!opcaoValida(corpo?.opcao)) return Response.json({ error: "opção inválida" }, { status: 400, headers: noStore });
  try {
    const s = await sessaoOuAnonima();
    if (!s) return Response.json({ error: "indisponível" }, { status: 503, headers: noStore });
    const story = await storyComEnquete(s.supabase, id);
    if (!story) return Response.json({ error: "enquete não encontrada" }, { status: 404, headers: noStore });
    const admin = createAdminClient();
    // Já votou: o primeiro voto vale (a chave primária garante 1 por pessoa).
    const { error } = await admin
      .from("story_enquete_votos")
      .upsert({ story_id: id, user_id: s.userId, opcao: corpo.opcao }, { onConflict: "story_id,user_id", ignoreDuplicates: true });
    if (error) return Response.json({ error: "falha ao votar" }, { status: 400, headers: noStore });
    return Response.json(await resultado(admin, id, s.userId, story.author_id), { headers: noStore });
  } catch {
    return Response.json({ error: "indisponível" }, { status: 503, headers: noStore });
  }
}
