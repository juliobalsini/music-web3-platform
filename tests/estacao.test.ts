import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { continuacaoDaEstacao } from "../lib/player/estacao.ts";

const f = (id: string, artistId: string, genre: string | null = null, mood: string | null = null) => ({ id, artistId, genre, mood });
const cat = [f("a1", "A", "rock"), f("a2", "A", "pop"), f("b1", "B", "rock"), f("c1", "C", "jazz"), f("d1", "D", null)];

describe("estação contínua (#455)", () => {
  it("mesmo artista, depois gênero, depois o resto", () => {
    const r = continuacaoDaEstacao(cat, cat[0], [], new Set()).map((x) => x.id);
    assert.deepEqual(r, ["a2", "b1", "c1", "d1"]);
  });
  it("não repete a atual nem as já na fila", () => {
    const r = continuacaoDaEstacao(cat, cat[0], [], new Set(["a2", "b1"])).map((x) => x.id);
    assert.deepEqual(r, ["c1", "d1"]);
  });
  it("programação entra antes do resto do catálogo", () => {
    const r = continuacaoDaEstacao(cat, cat[3], [cat[4]], new Set()).map((x) => x.id);
    assert.deepEqual(r, ["d1", "a1", "a2", "b1"]);
  });
  it("respeita o limite e devolve vazio quando tudo já está na fila", () => {
    assert.equal(continuacaoDaEstacao(cat, cat[0], [], new Set(), 2).length, 2);
    assert.deepEqual(continuacaoDaEstacao(cat, cat[0], [], new Set(cat.map((x) => x.id))), []);
  });
});
