import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { indiceDoMaior, kpisArtista, kpisOuvinte, variacaoPct } from "../lib/radio/kpis.ts";

const AGORA = Date.parse("2026-12-09T12:00:00Z");
const h = (horas: number) => new Date(AGORA - horas * 3_600_000).toISOString();
const faixas = [
  { id: "a", artistId: "x", genre: "jazz" },
  { id: "b", artistId: "y", genre: "jazz" },
  { id: "c", artistId: "y", genre: "rock" },
];

describe("kpis da semana", () => {
  it("variação % só com base", () => {
    assert.equal(variacaoPct(15, 10), 50);
    assert.equal(variacaoPct(5, 10), -50);
    assert.equal(variacaoPct(5, 0), null);
  });
  it("ouvinte: minutos vs semana anterior, faixas, gênero e artistas", () => {
    const ev = [
      { track_id: "a", started_at: h(1), seconds_listened: 600, is_valid: true },
      { track_id: "b", started_at: h(2), seconds_listened: 600, is_valid: true },
      { track_id: "c", started_at: h(3), seconds_listened: 0, is_valid: true },
      { track_id: "a", started_at: h(4), seconds_listened: 999, is_valid: false },
      { track_id: "a", started_at: h(24 * 8), seconds_listened: 600, is_valid: true },
    ];
    const [min, fx, gen, art] = kpisOuvinte(ev, faixas, AGORA);
    assert.equal(min.valor, "20");
    assert.equal(min.variacao, 100);
    assert.equal(fx.valor, "3");
    assert.equal(gen.valor, "67%");
    assert.equal(gen.rotulo, "jazz");
    assert.equal(art.valor, "2");
  });
  it("ouvinte sem escutas: zeros e sem quebrar", () => {
    const k = kpisOuvinte([], faixas, AGORA);
    assert.deepEqual(k.map((x) => x.fracao), [0, 0, 0, 0]);
    assert.equal(k[2].valor, "–");
  });
  it("artista: reproduções, dias ativos e faixa top", () => {
    const dias = ["a", "b", "c", "d", "e", "f", "hoje"].map((rotulo, i) => ({ rotulo, valor: i < 2 ? 3 : 0 }));
    const k = kpisArtista({ ouvintes: 9, ouvintesSemana: 2, reproducoes: 12, maisTocada: { id: "t", title: "T", reproducoes: 6 }, dias, semana: 6, semanaAnterior: 3 });
    assert.equal(k[0].variacao, 100);
    assert.equal(k[1].valor, "2");
    assert.equal(k[2].valor, "2/7");
    assert.equal(k[3].valor, "50%");
  });
  it("maior dia", () => {
    assert.equal(indiceDoMaior([{ valor: 0 }, { valor: 4 }, { valor: 4 }]), 1);
    assert.equal(indiceDoMaior([{ valor: 0 }]), -1);
  });
});
