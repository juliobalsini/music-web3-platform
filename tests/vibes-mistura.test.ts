import assert from "node:assert/strict";
import { test } from "node:test";

import type { FaixaListada } from "../lib/radio/rules.ts";
import { artistasParaConhecer, MAX_SEGUIDOS, misturar, ordenarMusicas, type TipoVibe } from "../lib/vibes/mistura.ts";

const itens = (tipo: TipoVibe, n: number) => Array.from({ length: n }, (_, i) => ({ tipo, i }));
const faixa = (id: string, artistId: string, plays: number, createdAt = "2026-12-01T00:00:00Z") =>
  ({ id, title: id, artistId, artistName: artistId.toUpperCase(), plays, createdAt }) as unknown as FaixaListada;

function maiorSequencia(tipos: TipoVibe[]): number {
  let max = 0;
  let atual = 0;
  tipos.forEach((t, i) => {
    atual = i > 0 && tipos[i - 1] === t ? atual + 1 : 1;
    max = Math.max(max, atual);
  });
  return max;
}

test("mistura segue as proporções 50/20/15/15 com estoque farto", () => {
  const r = misturar({ musica: itens("musica", 30), story: itens("story", 30), artista: itens("artista", 30), playlist: itens("playlist", 30) }, 20);
  const conta = (t: TipoVibe) => r.filter((i) => i.tipo === t).length;
  assert.equal(r.length, 20);
  assert.equal(conta("musica"), 10);
  assert.equal(conta("story"), 4);
  assert.equal(conta("artista"), 3);
  assert.equal(conta("playlist"), 3);
  assert.ok(maiorSequencia(r.map((i) => i.tipo)) <= MAX_SEGUIDOS);
});

test("sem stories, os outros tipos completam e nunca há 3 iguais seguidos enquanto houver alternativa", () => {
  const r = misturar({ musica: itens("musica", 30), story: [], artista: itens("artista", 5), playlist: itens("playlist", 5) }, 20);
  assert.equal(r.length, 20);
  assert.equal(r.filter((i) => i.tipo === "story").length, 0);
  assert.ok(maiorSequencia(r.map((i) => i.tipo)) <= MAX_SEGUIDOS);
});

test("só músicas: o feed não fica vazio (repete o tipo) e respeita o total", () => {
  assert.equal(misturar({ musica: itens("musica", 3) }, 20).length, 3);
  assert.deepEqual(misturar({}, 20), []);
});

test("cada lista mantém a própria ordem de prioridade", () => {
  const r = misturar({ musica: itens("musica", 6), playlist: itens("playlist", 2) }, 8);
  assert.deepEqual(r.filter((i) => i.tipo === "musica").map((i) => i.i), [0, 1, 2, 3, 4, 5]);
});

test("músicas: novidades com etiqueta Novidade, depois Pra você, sem repetir", () => {
  const a = faixa("a", "x", 1);
  const b = faixa("b", "x", 1);
  const r = ordenarMusicas([a], [a, b], [b]);
  assert.deepEqual(r.map((m) => [m.faixa.id, m.etiqueta]), [["a", "Novidade"], ["b", "Pra você"]]);
});

test("artistas para conhecer: pouco ouvidos primeiro, seguidos no fim, com a faixa mais ouvida", () => {
  const fs = [faixa("a1", "a", 100), faixa("b1", "b", 2), faixa("b2", "b", 8), faixa("c1", "c", 0)];
  const r = artistasParaConhecer(fs, new Set(["c"]));
  assert.deepEqual(r.map((x) => x.artistaId), ["b", "a", "c"]);
  assert.equal(r[0].faixa.id, "b2");
});
