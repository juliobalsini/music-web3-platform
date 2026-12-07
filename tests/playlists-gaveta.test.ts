import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { faixasDaAba, progressoPublicar, textoContador } from "../lib/playlists/sugestoes.ts";
import { faixasDoTema, semanaIso } from "../lib/playlists/tema.ts";

const f = (id: string, extra: Partial<{ genre: string; mood: string; likes: number }> = {}) => ({
  id, genre: extra.genre ?? null, mood: extra.mood ?? null, likes: extra.likes ?? 0, plays: 0, createdAt: "2026-12-01T00:00:00Z",
});
const base = { fixas: new Set<string>(), clima: "chuva" as const, genero: null, recentes: [], curtidas: new Set<string>(), tema: [] };

describe("Editor v2 (#337) — barra e contador", () => {
  it("progresso para publicar", () => {
    assert.deepEqual(progressoPublicar(0, 5), { fracao: 0, faltam: 5, pronta: false });
    assert.deepEqual(progressoPublicar(3, 5), { fracao: 0.6, faltam: 2, pronta: false });
    assert.deepEqual(progressoPublicar(9, 5), { fracao: 1, faltam: 0, pronta: true });
  });
  it("contador da gaveta", () => {
    assert.equal(textoContador(0, 0, 5, false), "0 adicionadas · faltam 5 para publicar");
    assert.equal(textoContador(1, 4, 5, false), "1 adicionada · falta 1 para publicar");
    assert.equal(textoContador(5, 5, 5, false), "5 adicionadas · pronta para publicar");
    assert.equal(textoContador(2, 9, 5, true), "2 adicionadas");
  });
});

describe("Editor v2 (#337) — abas da gaveta", () => {
  const cat = [f("a", { mood: "chuva" }), f("b", { likes: 9 }), f("c", { likes: 3 }), f("d")];
  it("sugestões: clima primeiro, depois populares; sem as fixas", () => {
    assert.deepEqual(faixasDaAba("sugestoes", cat, base).map((x) => x.id), ["a", "b", "c", "d"]);
    assert.deepEqual(faixasDaAba("sugestoes", cat, { ...base, fixas: new Set(["b"]) }).map((x) => x.id), ["a", "c", "d"]);
  });
  it("curtidas, recentes (ordem do histórico) e tema", () => {
    assert.deepEqual(faixasDaAba("curtidas", cat, { ...base, curtidas: new Set(["c", "b"]) }).map((x) => x.id), ["b", "c"]);
    assert.deepEqual(faixasDaAba("recentes", cat, { ...base, recentes: ["d", "x", "a"] }).map((x) => x.id), ["d", "a"]);
    assert.deepEqual(faixasDaAba("tema", cat, { ...base, tema: ["c"], fixas: new Set(["a"]) }).map((x) => x.id), ["c"]);
    assert.deepEqual(faixasDaAba("tema", cat, base), []);
  });
});

describe("faixasDoTema", () => {
  it("só playlists da semana atual, sem repetir", () => {
    const agora = Date.parse("2026-12-07T12:00:00Z");
    const s = semanaIso(agora);
    assert.deepEqual(
      faixasDoTema([{ tema: s, faixas: ["1", "2"] }, { tema: "2026-01", faixas: ["9"] }, { tema: s, faixas: ["2", "3"] }, { tema: null, faixas: ["8"] }], agora),
      ["1", "2", "3"],
    );
  });
});
