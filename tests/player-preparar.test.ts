import assert from "node:assert/strict";
import test from "node:test";

import { proximaParaPreparar } from "../lib/player/preparar.ts";

const fila = [{ id: "a" }, { id: "b" }, { id: "c" }];

test("prepara a próxima só depois de 70% da faixa", () => {
  assert.equal(proximaParaPreparar(fila, "a", 60, 100, false), null);
  assert.deepEqual(proximaParaPreparar(fila, "a", 70, 100, false), { id: "b" });
  assert.equal(proximaParaPreparar(fila, "a", 70, 0, false), null);
  assert.equal(proximaParaPreparar(fila, "a", 70, Number.NaN, false), null);
});

test("fim da fila: volta à primeira só na rádio contínua", () => {
  assert.equal(proximaParaPreparar(fila, "c", 90, 100, false), null);
  assert.deepEqual(proximaParaPreparar(fila, "c", 90, 100, true), { id: "a" });
  assert.equal(proximaParaPreparar([{ id: "a" }], "a", 90, 100, true), null);
  assert.equal(proximaParaPreparar(fila, "x", 90, 100, true), null);
});
