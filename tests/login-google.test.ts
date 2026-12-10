import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { ACAO_PENDENTE_VALIDADE_MS, acaoDaTela, acaoValida, lerAcao, serializarAcao } from "../lib/auth/acao-pendente.ts";
import {
  GOOGLE_CLIENT_ID_PADRAO,
  LOGIN_GIS_POR_PADRAO,
  gerarNonce,
  googleClientId,
  hashNonce,
  loginGisLigado,
  origemGoogleAutorizada,
  parseCredencialGoogle,
} from "../lib/auth/google.ts";

describe("login com Google Identity Services (#120, fatia 2)", () => {
  it("Client ID público como padrão; variável válida sobrescreve", () => {
    assert.equal(googleClientId(undefined), GOOGLE_CLIENT_ID_PADRAO);
    assert.equal(googleClientId("abc-1.apps.googleusercontent.com"), "abc-1.apps.googleusercontent.com");
    assert.equal(googleClientId("https://evil.example"), GOOGLE_CLIENT_ID_PADRAO);
    assert.match(GOOGLE_CLIENT_ID_PADRAO, /\.apps\.googleusercontent\.com$/);
  });

  it("flag do GIS: padrão no código, variável sobrescreve", () => {
    assert.equal(loginGisLigado(undefined), LOGIN_GIS_POR_PADRAO);
    assert.equal(loginGisLigado("0"), false);
    assert.equal(loginGisLigado("1"), true);
  });

  it("só carrega o Google na origem cadastrada (prévias e CI ficam com o botão antigo)", () => {
    assert.equal(origemGoogleAutorizada("https://radioon-ten.vercel.app", undefined), true);
    assert.equal(origemGoogleAutorizada("https://radioon.radioon.workers.dev", undefined), true);
    assert.equal(origemGoogleAutorizada("https://www.radioon.com.br", undefined), true);
    assert.equal(origemGoogleAutorizada("https://radioon-git-x-juliobalsinis-projects.vercel.app", undefined), false);
    assert.equal(origemGoogleAutorizada("http://localhost:3000", undefined), false);
    assert.equal(origemGoogleAutorizada("http://localhost:3000", "https://a.app, http://localhost:3000/"), true);
  });

  it("nonce: 64 hex aleatórios; o Google recebe o SHA-256 em hex", async () => {
    const n = gerarNonce();
    assert.match(n, /^[0-9a-f]{64}$/);
    assert.notEqual(n, gerarNonce());
    assert.equal(await hashNonce(n), createHash("sha256").update(n).digest("hex"));
  });

  it("servidor só aceita token com formato de JWT e nonce hex", () => {
    const nonce = "a".repeat(64);
    assert.deepEqual(parseCredencialGoogle("aa.bb.cc", nonce), { token: "aa.bb.cc", nonce });
    assert.equal(parseCredencialGoogle("aa.bb", nonce), null);
    assert.equal(parseCredencialGoogle("aa.bb.cc", "curto"), null);
    assert.equal(parseCredencialGoogle(`a.${"b".repeat(5000)}.c`, nonce), null);
    assert.equal(parseCredencialGoogle(null, nonce), null);
  });

  it("o servidor chama signInWithIdToken com nonce e tenta vincular a sessão anônima antes", () => {
    const fonte = readFileSync("app/login/actions.ts", "utf8");
    assert.match(fonte, /parseCredencialGoogle\(token, nonce\)/);
    assert.match(fonte, /entrarComTokenGoogle\(cred\.token, cred\.nonce\)/);
    const sessao = readFileSync("lib/auth/google-sessao.ts", "utf8");
    assert.match(sessao, /linkIdentity\(credenciais\)/);
    assert.match(sessao, /signInWithIdToken\(credenciais\)/);
  });
});

describe("ação pendente após entrar (#120)", () => {
  const agora = 1_000_000;
  it("só ids curtos tipo:valor", () => {
    assert.equal(acaoValida("seguir:00000000-0000-4000-8000-000000000201"), true);
    assert.equal(acaoValida("seguir"), false);
    assert.equal(acaoValida("javascript:alert(1)"), false);
    assert.equal(serializarAcao("x", "/", agora), null);
  });

  it("vale por 15 min e só na tela de destino", () => {
    const bruto = serializarAcao("seguir:abc", "/perfil/abc?x=1", agora);
    const p = lerAcao(bruto, agora + 1000);
    assert.ok(p);
    assert.equal(acaoDaTela(p, "seguir:abc", "/perfil/abc"), true);
    assert.equal(acaoDaTela(p, "seguir:abc", "/perfil/outro"), false);
    assert.equal(acaoDaTela(p, "seguir:outro", "/perfil/abc"), false);
    assert.equal(lerAcao(bruto, agora + ACAO_PENDENTE_VALIDADE_MS + 1), null);
    assert.equal(lerAcao("{lixo", agora), null);
    assert.equal(lerAcao(null, agora), null);
  });
});

describe("Google no toque (#332)", async () => {
  const { configGis, promptFalhou } = await import("../lib/auth/google.ts");
  it("prompt com FedCM, sem use_fedcm_for_button e sem login_hint", () => {
    const c = configGis("id.apps.googleusercontent.com", "ab", () => {}, { auto_select: false, use_fedcm_for_prompt: false });
    assert.equal("use_fedcm_for_button" in c, false);
    assert.equal(c.use_fedcm_for_prompt, true);
    assert.equal(c.auto_select, false);
    assert.equal("login_hint" in c, false);
  });

  it("gaveta não apareceu → redirecionamento; a pessoa fechou → fica", () => {
    assert.equal(promptFalhou({ isNotDisplayed: () => true }), true);
    assert.equal(promptFalhou({ isSkippedMoment: () => true, getSkippedReason: () => "issuing_failed" }), true);
    assert.equal(promptFalhou({ isSkippedMoment: () => true, getSkippedReason: () => "auto_cancel" }), true);
    assert.equal(promptFalhou({ isSkippedMoment: () => true }), true);
    assert.equal(promptFalhou({ isSkippedMoment: () => true, getSkippedReason: () => "user_cancel" }), false);
    assert.equal(promptFalhou({ isSkippedMoment: () => true, getSkippedReason: () => "tap_outside" }), false);
    assert.equal(promptFalhou({ isNotDisplayed: () => { throw new Error("FedCM"); }, isSkippedMoment: () => false }), false);
    assert.equal(promptFalhou({}), false);
  });

  it("o prompt só sai do clique: nada de prompt ao carregar nem botão renderizado pelo Google", () => {
    const fonte = readFileSync("components/google-gis.tsx", "utf8");
    assert.equal((fonte.match(/id\.prompt\(/g) ?? []).length, 1);
    const tocar = fonte.slice(fonte.indexOf("const tocar ="), fonte.indexOf("if (interno)"));
    assert.match(tocar, /id\.prompt\(/);
    assert.doesNotMatch(fonte, /renderButton\(/);
    assert.doesNotMatch(fonte, /button_auto_select/);
  });
});
