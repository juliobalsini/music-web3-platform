import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  destinoPosLogin,
  lerCookieRetorno,
  mesmoState,
  montarCookieRetorno,
  retornoProprioLigado,
  urlAutorizacaoGoogle,
  validarRetorno,
} from "../lib/auth/google-retorno.ts";

const S = "a".repeat(64);
const N = "b".repeat(64);
const JWT = "x.y.z";

describe("login Google com retorno no nosso domínio (#365)", () => {
  it("URL do Google: form_post, id_token, retorno nosso e só o hash do nonce", () => {
    const u = new URL(urlAutorizacaoGoogle({ clientId: "id.apps.googleusercontent.com", redirectUri: "https://radioon.radioon.workers.dev/auth/google/retorno", state: S, nonceHash: "h" }));
    assert.equal(u.origin + u.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
    assert.equal(u.searchParams.get("redirect_uri"), "https://radioon.radioon.workers.dev/auth/google/retorno");
    assert.equal(u.searchParams.get("response_type"), "id_token");
    assert.equal(u.searchParams.get("response_mode"), "form_post");
    assert.equal(u.searchParams.get("state"), S);
    assert.equal(u.searchParams.get("nonce"), "h");
    assert.equal(u.searchParams.get("prompt"), "select_account");
    assert.ok(!u.toString().includes("supabase"));
  });
  it("destino: só caminho interno fora das rotas técnicas", () => {
    assert.equal(destinoPosLogin("/explorar"), "/explorar");
    assert.equal(destinoPosLogin("/perfil/a.b?x=1"), "/perfil/a.b?x=1");
    assert.equal(destinoPosLogin("https://evil.com"), "/");
    assert.equal(destinoPosLogin("//evil.com"), "/");
    assert.equal(destinoPosLogin("/auth/callback"), "/");
    assert.equal(destinoPosLogin("/api/x"), "/");
    assert.equal(destinoPosLogin("/login?erro=1"), "/");
    assert.equal(destinoPosLogin("/entrar"), "/");
    assert.equal(destinoPosLogin("/entrarx"), "/entrarx");
    assert.equal(destinoPosLogin(undefined), "/");
  });
  it("cookie: ida e volta, destino com ponto, valores adulterados recusados", () => {
    const c = montarCookieRetorno({ state: S, nonce: N, destino: "/perfil/a.b" });
    assert.deepEqual(lerCookieRetorno(c), { state: S, nonce: N, destino: "/perfil/a.b" });
    assert.equal(lerCookieRetorno(montarCookieRetorno({ state: S, nonce: N, destino: "https://evil.com" }))?.destino, "/");
    assert.equal(lerCookieRetorno(undefined), null);
    assert.equal(lerCookieRetorno("abc"), null);
    assert.equal(lerCookieRetorno(`${"z".repeat(64)}.${N}.%2F`), null);
    assert.equal(lerCookieRetorno(`${S}.${N}.%E0%A4%A`), null);
  });
  it("state em tempo constante", () => {
    assert.ok(mesmoState(S, S));
    assert.ok(!mesmoState(S, N));
    assert.ok(!mesmoState(S, S.slice(1)));
  });
  it("validarRetorno: csrf, cancelamento, token e sucesso", () => {
    const c = montarCookieRetorno({ state: S, nonce: N, destino: "/explorar" });
    assert.deepEqual(validarRetorno(undefined, { state: S, id_token: JWT }), { ok: false, destino: "/login?erro=google", motivo: "sem-cookie" });
    assert.equal(validarRetorno(c, { state: N, id_token: JWT }).ok, false);
    assert.equal((validarRetorno(c, { id_token: JWT }) as { motivo: string }).motivo, "csrf");
    assert.deepEqual(validarRetorno(c, { state: S, error: "access_denied" }), { ok: false, destino: "/explorar", motivo: "cancelado" });
    assert.equal((validarRetorno(c, { state: S, id_token: "nao jwt" }) as { motivo: string }).motivo, "token");
    assert.deepEqual(validarRetorno(c, { state: S, id_token: JWT }), { ok: true, token: JWT, nonce: N, destino: "/explorar" });
  });
  it("chave: desligada por padrão até o URI ser cadastrado; sobrescrita 1/0", () => {
    assert.equal(retornoProprioLigado(undefined), false);
    assert.equal(retornoProprioLigado("1"), true);
    assert.equal(retornoProprioLigado("0"), false);
  });
  it("rota de retorno só aceita POST e limpa o cookie", () => {
    const fonte = readFileSync("app/auth/google/retorno/route.ts", "utf8");
    assert.match(fonte, /export async function POST/);
    assert.doesNotMatch(fonte, /export async function GET/);
    assert.match(fonte, /cookies\.delete\(\{ name: COOKIE_RETORNO/);
  });
});
