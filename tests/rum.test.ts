import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { grupoPais, lerAmostra, lerColo, lerPais, normalizarRota, percentil, resumoRum, textoPar } from "../lib/rum/rules.ts";

describe("RUM próprio (#354, fatia 5)", () => {
  it("rota sem id do item; desconhecida vira /outras", () => {
    assert.equal(normalizarRota("/"), "/");
    assert.equal(normalizarRota("/explorar?q=rock"), "/explorar");
    assert.equal(normalizarRota("/faixa/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"), "/faixa/[id]");
    assert.equal(normalizarRota("/perfil/x/"), "/perfil/[id]");
    assert.equal(normalizarRota("/ajustes/conta"), "/outras");
  });

  it("amostra: só rota conhecida, ms de 0 a 60 s arredondados, ao menos uma métrica", () => {
    assert.deepEqual(lerAmostra({ rota: "/", ttfb: 120.6, fcp: -1, lcp: 70_000, som: "x" }), { rota: "/", ttfb: 121, fcp: null, lcp: null, som: null });
    assert.equal(lerAmostra({ rota: "/faixa/123", ttfb: 1 }), null);
    assert.equal(lerAmostra({ rota: "/", ttfb: null }), null);
    assert.equal(lerAmostra(null), null);
  });

  it("país e borda: formatos fixos; desconhecido some", () => {
    assert.equal(lerPais("br"), "BR");
    assert.equal(lerPais("XX"), null);
    assert.equal(lerPais("T1"), null);
    assert.equal(lerPais("BRA"), null);
    assert.equal(lerColo("GRU"), "GRU");
    assert.equal(lerColo("gru"), null);
    assert.equal(grupoPais("AR"), "outros");
    assert.equal(grupoPais(null), "outros");
  });

  it("percentil e resumo por país (ordem fixa) e por rota", () => {
    assert.equal(percentil([], 50), null);
    assert.equal(percentil([400, 100, 300, 200], 50), 200);
    assert.equal(percentil([400, 100, 300, 200], 75), 300);
    const l = (rota: string, pais: string | null, ttfb: number, som: number | null = null) => ({ rota, pais, ttfb_ms: ttfb, fcp_ms: null, lcp_ms: null, som_ms: som });
    const r = resumoRum([l("/", "US", 300), l("/", "BR", 500, 900), l("/explorar", "BR", 700), l("/", "AR", 800)]);
    assert.deepEqual(r.porPais.map((g) => [g.grupo, g.n]), [["BR", 2], ["US", 1], ["outros", 1]]);
    assert.deepEqual(r.porPais[0].ttfb, [500, 700]);
    assert.deepEqual(r.porPais[0].som, [900, 900]);
    assert.deepEqual(r.porRota.map((g) => g.grupo), ["/", "/explorar"]);
    assert.equal(textoPar([500, 700]), "0.50 s / 0.70 s");
    assert.equal(textoPar([null, null]), "sem dados");
  });

  it("migration: RLS ligada, sem acesso direto e sem coluna pessoal", () => {
    const sql = readFileSync(new URL("../supabase/migrations/20261212010000_rum.sql", import.meta.url), "utf8");
    assert.match(sql, /alter table public\.rum_amostras enable row level security/);
    assert.match(sql, /using \(false\)/);
    const semComentarios = sql.replace(/--.*$/gm, "");
    assert.doesNotMatch(semComentarios, /user_id|\bip\b|user_agent/i);
    for (const rota of ["/", "/faixa/[id]", "/outras"]) assert.ok(new RegExp(/rota ~ '([^']+)'/.exec(sql)![1]).test(rota));
  });

  it("rota do beacon: mesma origem, limite por IP e corpo pequeno", () => {
    const src = readFileSync(new URL("../app/api/rum/route.ts", import.meta.url), "utf8");
    assert.match(src, /mesmaOrigem\(request\)/);
    assert.match(src, /dentroDoLimite\(ip\)/);
    assert.match(src, /> 1024/);
    const insert = /\.insert\(\{([\s\S]*?)\}\)/.exec(src)?.[1] ?? "";
    assert.match(insert, /rota:/);
    assert.doesNotMatch(insert, /\bip\b/);
  });
});
