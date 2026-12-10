/**
 * Login com Google por redirecionamento no NOSSO domínio (#365, DECISIONS 156).
 *
 * Sem a gaveta do GIS (aba anônima, FedCM indisponível), o reserva antigo era o `signInWithOAuth` do Supabase, e o
 * Google mostrava "Prosseguir para <projeto>.supabase.co". Aqui o navegador vai ao Google com
 * `response_type=id_token` + `response_mode=form_post` e `redirect_uri` no nosso domínio: o Google mostra o nosso
 * domínio e devolve (POST) o token de ID a `/auth/google/retorno`, que entra com `signInWithIdToken`.
 * É o mesmo fluxo do GIS em `ux_mode: "redirect"`, sem depender do script nem do botão renderizado do Google.
 *
 * CSRF: `state` aleatório num cookie httpOnly (o papel do `g_csrf_token` do GIS); o retorno exige cookie = corpo.
 * Nonce: o cru fica no mesmo cookie, o Google recebe só o hash SHA-256 (como no GIS).
 */
import { safeNext } from "./roles.ts";

/** Endpoint OIDC do Google. */
export const GOOGLE_AUTORIZAR = "https://accounts.google.com/o/oauth2/v2/auth";

/** Caminho do retorno (precisa estar em "Authorized redirect URIs" do cliente no Google Cloud). */
export const CAMINHO_RETORNO = "/auth/google/retorno";

/** Cookie com state, nonce cru e destino (10 min, só no caminho do retorno). */
export const COOKIE_RETORNO = "radioon_google_retorno";
export const COOKIE_RETORNO_PATH = "/auth/google";
export const RETORNO_MAX_IDADE_S = 600;

/**
 * Desligado até o Julio cadastrar o URI de retorno no Google (Sessão manual). Conferir sem login:
 * `curl -sL -o /dev/null -w '%{url_effective}'` na URL de `urlAutorizacaoGoogle` → sem `redirect_uri_mismatch`, ligar.
 * Sobrescrita no servidor: `GOOGLE_RETORNO_PROPRIO=1|0`.
 */
export const RETORNO_PROPRIO_POR_PADRAO = false;

/** Cookie de teste (E2E, só fora de produção): liga o retorno próprio. */
export const COOKIE_TESTE_RETORNO = "radioon_teste_google_retorno";

export function retornoProprioLigado(valor = process.env.GOOGLE_RETORNO_PROPRIO): boolean {
  if (valor === "1") return true;
  if (valor === "0") return false;
  return RETORNO_PROPRIO_POR_PADRAO;
}

/** Destinos que não fazem sentido depois do login (ou são técnicos) vão para a Rádio. */
const DESTINOS_FORA = /^\/(?:auth|api|login|entrar|_next)(?:[/?#]|$)/;

/** Destino pós-login: só caminho interno e fora das rotas técnicas; o resto vai para "/". */
export function destinoPosLogin(valor: unknown): string {
  const d = safeNext(valor, "/");
  return d.length > 512 || DESTINOS_FORA.test(d) ? "/" : d;
}

/** URL do Google com o retorno no nosso domínio. */
export function urlAutorizacaoGoogle(p: { clientId: string; redirectUri: string; state: string; nonceHash: string }): string {
  const u = new URL(GOOGLE_AUTORIZAR);
  u.search = new URLSearchParams({
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    response_type: "id_token",
    response_mode: "form_post",
    scope: "openid email profile",
    state: p.state,
    nonce: p.nonceHash,
    prompt: "select_account",
  }).toString();
  return u.toString();
}

export type DadosRetorno = { state: string; nonce: string; destino: string };

const HEX64 = /^[0-9a-f]{64}$/;

export function montarCookieRetorno(d: DadosRetorno): string {
  return `${d.state}.${d.nonce}.${encodeURIComponent(destinoPosLogin(d.destino))}`;
}

export function lerCookieRetorno(valor: string | undefined): DadosRetorno | null {
  if (!valor || valor.length > 1200) return null;
  // state e nonce têm 64 caracteres fixos; o destino (que pode ter ".") é o resto.
  const state = valor.slice(0, 64);
  const nonce = valor.slice(65, 129);
  const destino = valor.slice(130);
  if (valor[64] !== "." || valor[129] !== "." || !HEX64.test(state) || !HEX64.test(nonce)) return null;
  try {
    return { state, nonce, destino: destinoPosLogin(decodeURIComponent(destino)) };
  } catch {
    return null;
  }
}

/** Comparação em tempo constante (state do cookie x state do corpo). */
export function mesmoState(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

export type ResultadoRetorno = { ok: true; token: string; nonce: string; destino: string } | { ok: false; destino: string; motivo: string };

/**
 * Confere o POST do Google: cookie presente, state igual ao do cookie e token de ID no formato. `error` (a pessoa
 * cancelou) volta ao destino sem entrar.
 */
export function validarRetorno(cookie: string | undefined, corpo: { state?: unknown; id_token?: unknown; error?: unknown }): ResultadoRetorno {
  const dados = lerCookieRetorno(cookie);
  if (!dados) return { ok: false, destino: "/login?erro=google", motivo: "sem-cookie" };
  if (typeof corpo.state !== "string" || !mesmoState(corpo.state, dados.state)) {
    return { ok: false, destino: "/login?erro=google", motivo: "csrf" };
  }
  if (typeof corpo.error === "string" && corpo.error) return { ok: false, destino: dados.destino, motivo: "cancelado" };
  const token = corpo.id_token;
  if (typeof token !== "string" || token.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    return { ok: false, destino: "/login?erro=google", motivo: "token" };
  }
  return { ok: true, token, nonce: dados.nonce, destino: dados.destino };
}
