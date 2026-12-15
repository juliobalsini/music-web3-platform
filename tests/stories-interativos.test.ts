import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  areaOpcao,
  caixaInterativo,
  dataLocalParaIso,
  interativoDoBanco,
  interativoNovo,
  isoParaDataLocal,
  opcaoValida,
  parseInterativo,
  percentuais,
  restante,
} from "../lib/stories/interativos.ts";

const AGORA = Date.parse("2026-12-15T12:00:00Z");
const pos = { x: 540, y: 1200, escala: 1, rotacao: 0, variante: "claro" };

describe("figurinhas interativas (#387, fatia 3)", () => {
  it("sem interativo: null; formato estranho é recusado", () => {
    assert.deepEqual(parseInterativo(undefined, AGORA), { ok: true, value: null });
    assert.equal(parseInterativo("x", AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "quiz" }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, x: 5000, tipo: "enquete", pergunta: "", opcoes: ["a", "b"] }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, variante: "rosa", tipo: "enquete", pergunta: "", opcoes: ["a", "b"] }, AGORA).ok, false);
  });

  it("enquete: 2 opções preenchidas, limites de tamanho e só os campos conhecidos", () => {
    const r = parseInterativo({ ...pos, tipo: "enquete", pergunta: "  Qual   som? ", opcoes: [" Calmo ", "Agitado"], extra: "<script>" }, AGORA);
    assert.ok(r.ok && r.value);
    assert.deepEqual(r.value, { tipo: "enquete", pergunta: "Qual som?", opcoes: ["Calmo", "Agitado"], ...pos });
    assert.equal(parseInterativo({ ...pos, tipo: "enquete", pergunta: "", opcoes: ["a"] }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "enquete", pergunta: "", opcoes: ["a", "  "] }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "enquete", pergunta: "x".repeat(61), opcoes: ["a", "b"] }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "enquete", pergunta: "", opcoes: ["a".repeat(25), "b"] }, AGORA).ok, false);
    // Pergunta é opcional (a enquete pode ser só as opções).
    assert.equal(parseInterativo({ ...pos, tipo: "enquete", pergunta: "", opcoes: ["a", "b"] }, AGORA).ok, true);
  });

  it("contagem: nome e data no futuro, em até 1 ano; ao ler do banco a data passada vale", () => {
    const amanha = new Date(AGORA + 86400_000).toISOString();
    const r = parseInterativo({ ...pos, tipo: "contagem", titulo: "Single", alvo: amanha }, AGORA);
    assert.ok(r.ok && r.value?.tipo === "contagem" && r.value.alvo === amanha);
    assert.equal(parseInterativo({ ...pos, tipo: "contagem", titulo: "", alvo: amanha }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "contagem", titulo: "S", alvo: new Date(AGORA - 1000).toISOString() }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "contagem", titulo: "S", alvo: new Date(AGORA + 400 * 86400_000).toISOString() }, AGORA).ok, false);
    assert.equal(parseInterativo({ ...pos, tipo: "contagem", titulo: "S", alvo: "ontem" }, AGORA).ok, false);
    const passado = { ...pos, tipo: "contagem", titulo: "S", alvo: "2020-01-01T00:00:00.000Z" };
    assert.equal(interativoDoBanco(passado)?.tipo, "contagem");
    assert.equal(interativoDoBanco({ tipo: "x" }), null);
    assert.equal(interativoDoBanco(null), null);
  });

  it("restante: dias, horas, minutos e segundos; chegou quando passa", () => {
    const alvo = new Date(AGORA + 2 * 86400_000 + 3 * 3600_000 + 4 * 60_000 + 5_000).toISOString();
    assert.deepEqual(restante(alvo, AGORA), { dias: 2, horas: 3, min: 4, seg: 5, chegou: false });
    assert.deepEqual(restante(alvo, AGORA + 3 * 86400_000), { dias: 0, horas: 0, min: 0, seg: 0, chegou: true });
    assert.equal(restante("x", AGORA).chegou, true);
  });

  it("percentuais somam 100; sem votos, zero", () => {
    assert.deepEqual(percentuais([0, 0]), [0, 0]);
    assert.deepEqual(percentuais([1, 2]), [33, 67]);
    assert.deepEqual(percentuais([5, 0]), [100, 0]);
  });

  it("caixa, área das opções, nova figurinha, voto e datas locais", () => {
    assert.deepEqual(caixaInterativo("enquete"), { largura: 760, altura: 452 });
    assert.deepEqual(caixaInterativo("contagem"), { largura: 760, altura: 401 });
    const a = areaOpcao(1);
    assert.ok(a.top > areaOpcao(0).top && a.top + a.height < 1);
    const n = interativoNovo({ tipo: "enquete", pergunta: "", opcoes: ["a", "b"] });
    assert.equal(n.variante, "claro");
    assert.equal(n.x, 540);
    assert.ok(opcaoValida(0) && opcaoValida(1) && !opcaoValida(2) && !opcaoValida("0"));
    assert.equal(dataLocalParaIso("ontem"), null);
    const iso = dataLocalParaIso("2027-01-10T20:30");
    assert.ok(iso);
    assert.equal(isoParaDataLocal(iso!), "2027-01-10T20:30");
  });
});
