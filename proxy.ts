import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { destinoLinkRadio } from "@/lib/compartilhar/link-radio";
import { getSupabasePublicKey, getSupabaseUrl } from "@/lib/supabase/env";
import { serverTiming } from "@/lib/supabase/tempo";

// Renova a sessão do Supabase (cookies) a cada navegação de página.
export async function proxy(request: NextRequest) {
  // Marcador lido por /diagnostico: prova que o proxy rodou nesta requisição (sem dado pessoal).
  request.headers.set("x-radioon-proxy", "1");
  // Link do Player On (#404): pessoas vão direto para a Rádio com a faixa no topo; robôs de prévia leem a meta OG.
  const destino = destinoLinkRadio(request.nextUrl.pathname, request.nextUrl.searchParams, request.headers.get("user-agent"));
  if (destino) return NextResponse.redirect(new URL(destino, request.url), 307);
  let response = NextResponse.next({ request });
  // Server-Timing (#354): quanto da resposta foi a renovação da sessão (ida ao Supabase Auth).
  const inicio = performance.now();
  let auth = "sem sessao";
  try {
    const supabase = createServerClient(getSupabaseUrl(), getSupabasePublicKey(), {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    if (data.user) auth = "sessao";
  } catch {
    // Sem variáveis do Supabase (testes/prévias): segue sem sessão.
  }
  response.headers.set("Server-Timing", serverTiming([{ nome: "auth", ms: performance.now() - inicio, desc: auth }]));
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|sw.js|demo|brand).*)"],
};
