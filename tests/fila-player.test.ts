import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { moverItem, proximasDaFila, removerDaLista } from "../lib/player/fila.ts";

const f = (...ids: string[]) => ids.map((id) => ({ id }));

describe("fila do player", () => {
  it("move um item e ignora índices inválidos", () => {
    assert.deepEqual(moverItem(f("a", "b", "c"), 0, 2).map((x) => x.id), ["b", "c", "a"]);
    const l = f("a", "b");
    assert.equal(moverItem(l, 0, 5), l);
  });
  it("remove, exceto a faixa tocando", () => {
    assert.deepEqual(removerDaLista(f("a", "b", "c"), "b", "a").map((x) => x.id), ["a", "c"]);
    const l = f("a", "b");
    assert.equal(removerDaLista(l, "a", "a"), l);
  });
  it("A seguir vem da fila real, limitado a 3", () => {
    const fila = f("a", "b", "c", "d", "e", "g");
    assert.deepEqual(proximasDaFila(fila, "b").map((x) => x.id), ["c", "d", "e"]);
    assert.deepEqual(proximasDaFila(fila, "g"), []);
    assert.deepEqual(proximasDaFila(fila, "fora"), []);
    assert.deepEqual(proximasDaFila(fila, null), []);
  });
});
