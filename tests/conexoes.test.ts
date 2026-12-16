import assert from "node:assert/strict";
import { test } from "node:test";

import { montarConexoes } from "../lib/seguir/rules.ts";

const perfis = new Map([
  ["a", { nome: "Ana", foto: "/a.jpg" }],
  ["b", { nome: "Beto", foto: null }],
  ["c", { nome: "Cris", foto: null }],
  ["eu", { nome: "Eu", foto: null }],
]);

test("seguindo primeiro (mais recente antes), depois seguidores, sem repetir nem excluídos", () => {
  const r = montarConexoes(
    "eu",
    [{ id: "a", desde: "2026-12-01" }, { id: "b", desde: "2026-12-10" }],
    [{ id: "a", desde: "2026-12-02" }, { id: "c", desde: "2026-12-03" }, { id: "x", desde: "2026-12-04" }, { id: "eu", desde: "2026-12-05" }],
    perfis,
  );
  assert.deepEqual(r.itens.map((c) => [c.id, c.seguindo]), [["b", true], ["a", true], ["c", false]]);
  assert.equal(r.total, 3);
});

test("limite de itens com o total real", () => {
  const muitos = new Map([...Array(25)].map((_, i) => [`p${i}`, { nome: `P${i}`, foto: null }]));
  const r = montarConexoes("eu", [...muitos.keys()].map((id, i) => ({ id, desde: String(i).padStart(3, "0") })), [], muitos);
  assert.equal(r.itens.length, 20);
  assert.equal(r.total, 25);
  assert.equal(r.itens[0].id, "p24");
});
