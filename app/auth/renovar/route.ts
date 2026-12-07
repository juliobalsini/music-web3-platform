import { NextResponse, type NextRequest } from "next/server";

import { safeNext } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

/**
 * Renova a sessão (access token expirado, refresh válido) e volta à página de origem. Server Components
 * não gravam cookies; se o proxy não rodar no Worker, é aqui que o cookie renovado é gravado (#317).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const destino = safeNext(searchParams.get("next"), "/");
  try {
    const supabase = await createClient();
    await supabase.auth.getUser();
  } catch {
    // volta mesmo assim; a página decide (sem loop: o destino leva ?r=1)
  }
  const resposta = NextResponse.redirect(new URL(destino, origin));
  resposta.headers.set("Cache-Control", "no-store");
  return resposta;
}
