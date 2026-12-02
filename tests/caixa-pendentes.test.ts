import { test } from "node:test";
import assert from "node:assert/strict";
import { pendentes } from "../scripts/caixa-pendentes.mjs";

const j = (id: number, t: string, body: string) => ({ id, created_at: t, user: { login: "juliobalsini" }, body });

test("dois pacotes chegando durante uma execução ativa ficam pendentes até a resposta citar os ids", () => {
  const base = [
    j(10, "2026-12-02T10:00:00Z", "aprovado: novas issues\n### ISSUE"),
    j(11, "2026-12-02T10:05:00Z", "aprovado: novas issues\n### ISSUE"),
    j(12, "2026-12-02T10:10:00Z", "<!-- agente --> Pacote 10 tratado"),
  ];
  assert.deepEqual(pendentes(base, 0).map((c: { id: number }) => c.id), [11]);
  base.push(j(13, "2026-12-02T10:11:00Z", "<!-- agente --> Pacote 11 tratado"));
  assert.deepEqual(pendentes(base, 0), []);
});

test("ignora outros autores, respostas do agente e ids já conferidos", () => {
  const outros = [
    { ...j(20, "2026-12-02T10:00:00Z", "aprovado: novas issues"), user: { login: "x" } },
    j(21, "2026-12-02T10:01:00Z", "<!-- agente --> aprovado: novas issues"),
    j(22, "2026-12-02T10:02:00Z", "aprovado: novas issues"),
  ];
  assert.deepEqual(pendentes(outros, 0).map((c: { id: number }) => c.id), [22]);
  assert.deepEqual(pendentes(outros, 22), []);
});
