import { cookies } from "next/headers";

import { demoAtivo } from "@/lib/radio/demo";
import { getSessaoAny } from "@/lib/session";

const noStore = { "Cache-Control": "private, no-store" };

async function demo() {
  return demoAtivo() && !!(await cookies()).get("radioon_demo_menu")?.value;
}

async function conta() {
  try {
    const s = await getSessaoAny();
    return s && !s.anonimo ? s : null;
  } catch {
    return null;
  }
}

// Recompensas (#404): "Quero participar" grava o interesse da própria conta (RLS: só a própria linha, sem anônimo).
// Sem dinheiro nem pontos: só a lista de quem quer participar quando o apoio aos artistas existir.
export async function GET() {
  if (await demo()) return Response.json({ participando: false }, { headers: noStore });
  const s = await conta();
  if (!s) return Response.json({ error: "login necessário" }, { status: 401, headers: noStore });
  const { data } = await s.supabase.from("recompensas_interesse").select("user_id").eq("user_id", s.userId).maybeSingle();
  return Response.json({ participando: !!data }, { headers: noStore });
}

export async function POST() {
  // E2E (só fora de produção): responde como gravado, sem banco.
  if (await demo()) return Response.json({ participando: true }, { headers: noStore });
  const s = await conta();
  if (!s) return Response.json({ error: "login necessário" }, { status: 401, headers: noStore });
  const { error } = await s.supabase.from("recompensas_interesse").insert({ user_id: s.userId });
  // 23505: já estava na lista (segundo toque ou outro aparelho) — vale como sucesso.
  if (error && error.code !== "23505") return Response.json({ error: "indisponível agora" }, { status: 503, headers: noStore });
  return Response.json({ participando: true }, { headers: noStore });
}
