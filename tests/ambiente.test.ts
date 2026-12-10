import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { ehProducao } from "../lib/ambiente.ts";

describe("ehProducao (padrão seguro)", () => {
  it("produção por padrão, sem variáveis da Vercel", () => {
    assert.equal(ehProducao({ NODE_ENV: "production" }), true);
    assert.equal(ehProducao({ NODE_ENV: "production", APP_ENV: "production" }), true);
  });
  it("só preview/test/development ou NODE_ENV diferente desligam", () => {
    for (const a of ["preview", "test", "development", " TEST "]) assert.equal(ehProducao({ NODE_ENV: "production", APP_ENV: a }), false);
    assert.equal(ehProducao({ NODE_ENV: "development" }), false);
    assert.equal(ehProducao({ NODE_ENV: "production", VERCEL_ENV: "preview" }), false);
  });
  it("NODE_ENV ausente (Worker do Cloudflare) é produção; APP_ENV=test não é (#295)", () => {
    assert.equal(ehProducao({}), true);
    assert.equal(ehProducao({ APP_ENV: "production" }), true);
    assert.equal(ehProducao({ APP_ENV: "test" }), false);
  });
  it("demo, play demo e modos de teste do login passam por ehProducao()", () => {
    const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.match(ler("lib/radio/demo.ts"), /return !ehProducao\(\) &&/);
    const login = ler("app/login/actions.ts");
    assert.equal((login.match(/ehProducao\(\)/g) ?? []).length, 3);
    assert.match(ler("app/auth/google/retorno/route.ts"), /!ehProducao\(\) && request\.cookies/);
    assert.doesNotMatch(login + ler("lib/radio/demo.ts"), /VERCEL_ENV/);
    // o play só serve tom.wav se demoAtivo() (que exige !ehProducao())
    assert.match(ler("app/api/tracks/[id]/play/route.ts"), /demoAtivo\(\) && ehFaixaDemo/);
  });
});
