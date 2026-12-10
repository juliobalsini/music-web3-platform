import assert from "node:assert/strict";
import test from "node:test";

import { ouvintesNoPeriodo, textoOuvintes } from "../lib/perfil/ouvintes.ts";

const AGORA = Date.parse("2026-12-10T12:00:00Z");
const dia = 24 * 60 * 60 * 1000;
const em = (d: number) => new Date(AGORA - d * dia).toISOString();

test("ouvintesNoPeriodo conta pessoas diferentes só nos últimos 28 dias", () => {
  const linhas = [
    { user_id: "a", started_at: em(1) },
    { user_id: "a", started_at: em(2) },
    { user_id: "b", started_at: em(27) },
    { user_id: "c", started_at: em(29) },
    { user_id: "d", started_at: "data ruim" },
  ];
  assert.equal(ouvintesNoPeriodo(linhas, AGORA), 2);
  assert.equal(ouvintesNoPeriodo(linhas, AGORA, 30), 3);
  assert.equal(ouvintesNoPeriodo([], AGORA), 0);
});

test("textoOuvintes no singular e com milhar", () => {
  assert.equal(textoOuvintes(1), "1 ouvinte no mês");
  assert.equal(textoOuvintes(1234), "1.234 ouvintes no mês");
  assert.equal(textoOuvintes(0), "0 ouvintes no mês");
});
