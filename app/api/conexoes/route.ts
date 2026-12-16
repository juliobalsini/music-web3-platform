import { cookies } from "next/headers";

import { conexoesDemo, demoAtivo } from "@/lib/radio/demo";
import { montarConexoes } from "@/lib/seguir/rules";
import { getSessaoAny } from "@/lib/session";
import { perfisResumidos } from "@/lib/stories/bio-queries";

const noStore = { "Cache-Control": "private, no-store" };

// Carrossel do menu lateral (#404): quem você segue e quem te segue (RLS de follows: só os vínculos da própria conta).
// Sem conta de verdade → 401 (o menu mostra só o resto).
export async function GET() {
  // E2E: a prévia não tem conta; fora de produção o cookie da gaveta logada (`radioon_demo_menu`) usa a demonstração.
  if (demoAtivo() && (await cookies()).get("radioon_demo_menu")?.value) {
    const d = conexoesDemo();
    const perfis = await perfisResumidos([...d.seguindo, ...d.seguidores].map((v) => v.id), d.nomes);
    return Response.json(montarConexoes("demo-lia", d.seguindo, d.seguidores, perfis), { headers: noStore });
  }
  let sessao;
  try {
    sessao = await getSessaoAny();
  } catch {
    sessao = null;
  }
  if (!sessao || sessao.anonimo) return Response.json({ error: "login necessário" }, { status: 401, headers: noStore });
  const [seguindo, seguidores] = await Promise.all([
    sessao.supabase.from("follows").select("followed_id, created_at").eq("follower_id", sessao.userId).order("created_at", { ascending: false }).limit(200),
    sessao.supabase.from("follows").select("follower_id, created_at").eq("followed_id", sessao.userId).order("created_at", { ascending: false }).limit(200),
  ]);
  const a = ((seguindo.data ?? []) as { followed_id: string; created_at: string }[]).map((l) => ({ id: l.followed_id, desde: l.created_at }));
  const b = ((seguidores.data ?? []) as { follower_id: string; created_at: string }[]).map((l) => ({ id: l.follower_id, desde: l.created_at }));
  const perfis = await perfisResumidos([...new Set([...a, ...b].map((v) => v.id))]);
  return Response.json(montarConexoes(sessao.userId, a, b, perfis), { headers: noStore });
}
