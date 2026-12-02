import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { acaoAnterior, acaoDoDeslize, moverItem, proximasDaFila, removerDaLista } from "../lib/player/fila.ts";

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

describe("anterior e deslize (#258)", () => {
  it("passados 3 s reinicia a faixa", () => {
    assert.deepEqual(acaoAnterior(f("a", "b"), "b", 3.5), { tipo: "reiniciar" });
  });
  it("até 3 s vai para a anterior da fila", () => {
    assert.deepEqual(acaoAnterior(f("a", "b", "c"), "c", 1), { tipo: "tocar", faixa: { id: "b" } });
    assert.deepEqual(acaoAnterior(f("a", "b"), "b", 3), { tipo: "tocar", faixa: { id: "a" } });
  });
  it("no início da fila, fora dela ou sem faixa, reinicia", () => {
    assert.deepEqual(acaoAnterior(f("a", "b"), "a", 0), { tipo: "reiniciar" });
    assert.deepEqual(acaoAnterior(f("a", "b"), "x", 0), { tipo: "reiniciar" });
    assert.deepEqual(acaoAnterior(f("a"), null, 0), { tipo: "reiniciar" });
  });
  it("deslizar: direita = anterior, esquerda = próxima; curto ou vertical não conta", () => {
    assert.equal(acaoDoDeslize(80, 5), "anterior");
    assert.equal(acaoDoDeslize(-80, 5), "proxima");
    assert.equal(acaoDoDeslize(40, 0), null);
    assert.equal(acaoDoDeslize(80, 70), null);
  });
});
