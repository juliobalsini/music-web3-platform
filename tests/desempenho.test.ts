import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fracaoContagem, indiceDoMaiorDia, kpisArtista, kpisOuvinte, rotuloAcessivel, textoVariacao, variacaoPct } from "../lib/desempenho.ts";

const agora = Date.parse("2026-12-08T12:00:00Z");
const faixas = [
  { id: "t1", artistId: "a1", genre: "rock" },
  { id: "t2", artistId: "a2", genre: "rock" },
  { id: "t3", artistId: "a2", genre: "jazz" },
];

describe("desempenho (#322)", () => {
  it("variação e texto", () => {
    assert.equal(variacaoPct(12, 10), 20);
    assert.equal(variacaoPct(5, 0), null);
    assert.equal(textoVariacao(20), "▲ 20%");
    assert.equal(textoVariacao(-5), "▼ 5%");
    assert.equal(textoVariacao(null), "");
    assert.equal(fracaoContagem(0, 0), 0);
    assert.equal(fracaoContagem(5, 10), 0.5);
  });
  it("maior dia", () => {
    assert.equal(indiceDoMaiorDia([0, 0]), -1);
    assert.equal(indiceDoMaiorDia([1, 3, 3]), 1);
  });
  it("kpis do ouvinte", () => {
    const ev = (track_id: string, dia: string, seconds_listened: number) => ({ track_id, started_at: `${dia}T10:00:00Z`, seconds_listened, is_valid: true });
    const k = kpisOuvinte([ev("t1", "2026-12-08", 120), ev("t2", "2026-12-07", 60), ev("t2", "2026-12-06", 60), ev("t1", "2026-11-30", 60)], faixas, agora, (g) => g.toUpperCase());
    assert.equal(k[0].valor, "4");
    assert.equal(k[0].variacao, 300);
    assert.equal(k[1].valor, "2");
    assert.equal(k[2].valor, "100%");
    assert.equal(k[2].rotulo, "ROCK");
    assert.equal(k[3].valor, "2");
    assert.match(rotuloAcessivel(k[0]), /Minutos: 4 minutos na semana, alta de 300%/);
  });
  it("kpis do artista", () => {
    const k = kpisArtista({ semana: 10, semanaAnterior: 20, ouvintes: 3, reproducoes: 40, maisTocada: { title: "X", reproducoes: 10 } }, 2);
    assert.equal(k[0].variacao, -50);
    assert.equal(k[3].valor, "25%");
    assert.equal(kpisArtista({ semana: 0, semanaAnterior: 0, ouvintes: 0, reproducoes: 0, maisTocada: null }, 0)[3].valor, "0%");
  });
});
