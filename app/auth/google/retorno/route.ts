import { NextResponse, type NextRequest } from "next/server";

import { ehProducao } from "@/lib/ambiente";
import { COOKIE_TESTE_GIS, TOKEN_TESTE_GOOGLE } from "@/lib/auth/google";
import { COOKIE_RETORNO, COOKIE_RETORNO_PATH, validarRetorno } from "@/lib/auth/google-retorno";
import { entrarComTokenGoogle } from "@/lib/auth/google-sessao";
import { NEXT_COOKIE } from "@/lib/auth/roles";

/**
 * Retorno do Google no nosso domínio (#365): POST `form_post` com `id_token` e `state`. Confere o state com o cookie
 * (CSRF), entra com `signInWithIdToken` (nonce cru do cookie) e volta à página de origem (303, vira GET).
 */
export async function POST(request: NextRequest) {
  const origem = request.nextUrl.origin;
  let corpo: Record<string, unknown> = {};
  try {
    corpo = Object.fromEntries(await request.formData());
  } catch {
    /* corpo inválido: cai na recusa */
  }
  const r = validarRetorno(request.cookies.get(COOKIE_RETORNO)?.value, corpo);
  let destino = r.destino;
  if (r.ok) {
    // Modo de teste do E2E (só fora de produção, com o cookie): não fala com o Supabase nem cria sessão.
    const teste = !ehProducao() && request.cookies.get(COOKIE_TESTE_GIS)?.value === "1";
    let entrou = false;
    try {
      entrou = teste ? r.token === TOKEN_TESTE_GOOGLE : await entrarComTokenGoogle(r.token, r.nonce);
    } catch {
      entrou = false;
    }
    if (!entrou) destino = "/login?erro=google";
  } else if (r.motivo !== "cancelado") {
    console.warn(`login-google: retorno recusado (${r.motivo})`);
  }
  const resposta = NextResponse.redirect(new URL(destino, origem), 303);
  resposta.cookies.delete({ name: COOKIE_RETORNO, path: COOKIE_RETORNO_PATH });
  resposta.cookies.delete({ name: NEXT_COOKIE, path: "/auth" });
  return resposta;
}
