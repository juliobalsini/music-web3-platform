import assert from "node:assert/strict";
import { test } from "node:test";
import { montarGrafo } from "../lib/player/eq.ts";

test("montarGrafo: EQ plano com atenuação ou sem ganho não monta", () => {
  assert.equal(montarGrafo({ existe: false, lin: 1, plano: true }), false);
  assert.equal(montarGrafo({ existe: false, lin: 0.6, plano: true }), false);
});
test("montarGrafo: reforço com EQ plano não monta (tela apagada, #385)", () => {
  assert.equal(montarGrafo({ existe: false, lin: 1.5, plano: true }), false);
});
test("montarGrafo: EQ ativo ou grafo existente montam", () => {
  assert.equal(montarGrafo({ existe: false, lin: 0.6, plano: false }), true);
  assert.equal(montarGrafo({ existe: true, lin: 1, plano: true }), true);
});
