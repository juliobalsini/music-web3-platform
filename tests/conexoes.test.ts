import assert from "node:assert/strict";
import { describe, it, test } from "node:test";

import { completarComSugestoes, LINHA_CONEXOES, MINIMO_CONEXOES, misturarSugestoes, montarConexoes } from "../lib/seguir/rules.ts";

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

describe("Para conhecer (#433)", () => {
  const perfil = (nome: string) => ({ nome, foto: null });
  it("mistura as fontes em rodízio, sem repetir nem excluídos", () => {
    const r = misturarSugestoes([["a1", "a2"], ["b1", "a1", "b2"], ["c1"]], new Set(["eu", "b2"]), 10);
    assert.deepEqual(r, ["a1", "b1", "c1", "a2"]);
    assert.deepEqual(misturarSugestoes([["a1", "a2", "a3"]], new Set(), 2), ["a1", "a2"]);
    assert.deepEqual(misturarSugestoes([], new Set(), 5), []);
  });
  it("conexões primeiro, sugestões no fim; só perfis reais e públicos", () => {
    const base = { itens: [{ id: "s1", nome: "S", foto: null, seguindo: true }], total: 1 };
    const perfis = new Map([["x", perfil("X")], ["y", perfil("Y")], ["s1", perfil("S")]]);
    const r = completarComSugestoes(base, ["x", "fantasma", "y", "s1"], perfis, new Set(["x", "s1", "fantasma"]));
    assert.deepEqual(r.itens.map((c) => c.id), ["s1", "x"]); // y é privado; fantasma não existe; s1 já está
    assert.equal(r.itens[1].sugestao, true);
    assert.equal(r.total, 1);
  });
  it("sugestões somem quando as conexões crescem; a linha tem teto", () => {
    const cheia = { itens: Array.from({ length: MINIMO_CONEXOES }, (_, i) => ({ id: `c${i}`, nome: "C", foto: null, seguindo: true })), total: 9 };
    assert.equal(completarComSugestoes(cheia, ["x"], new Map([["x", perfil("X")]]), new Set(["x"])), cheia);
    const ids = Array.from({ length: 30 }, (_, i) => `p${i}`);
    const r = completarComSugestoes({ itens: [], total: 0 }, ids, new Map(ids.map((id) => [id, perfil(id)])), new Set(ids));
    assert.equal(r.itens.length, LINHA_CONEXOES);
  });
});
