import assert from "node:assert/strict";
import test from "node:test";

import { artistasDasPlaylists, artistasPreferidos, filaDoTocar, linksDoSobre, maisTocadas, rankear, textoEscutasGeradas } from "../lib/perfil/publico.ts";

test("rankear: mais frequente primeiro, empate pela 1ª aparição, sem excluídos nem vazios, com limite", () => {
  assert.deepEqual(rankear(["a", "b", "b", "c", "a", "b", null, ""]), ["b", "a", "c"]);
  assert.deepEqual(rankear(["a", "b", "b"], new Set(["b"])), ["a"]);
  assert.deepEqual(rankear(["a", "b", "c"], new Set(), 2), ["a", "b"]);
});

test("artistas preferidos: donos das faixas ouvidas, sem a própria pessoa nem faixa fora do catálogo", () => {
  const artistaDe = new Map([["t1", "A"], ["t2", "B"], ["t3", "EU"]]);
  assert.deepEqual(artistasPreferidos(["t2", "t1", "t1", "t3", "t3", "t3", "x"], artistaDe, "EU"), ["A", "B"]);
});

test("mais tocadas: até 5, só do catálogo publicado", () => {
  const cat = new Set(["a", "b", "c", "d", "e", "f"]);
  assert.deepEqual(maisTocadas(["f", "a", "a", "x", "x", "x", "b", "c", "d", "e"], cat), ["a", "f", "b", "c", "d"]);
});

test("artistas que o playlister curte: os que mais aparecem nas playlists, sem ele", () => {
  const artistaDe = new Map([["t1", "A"], ["t2", "B"], ["t3", "P"]]);
  assert.deepEqual(artistasDasPlaylists([["t1", "t2"], ["t2", "t3"]], artistaDe, "P"), ["B", "A"]);
});

test("links do Sobre viram ícones na ordem das redes; inválido some", () => {
  const l = linksDoSobre({ links: { site: "https://lia.com.br", instagram: "https://instagram.com/lianorte", youtube: "http://youtube.com/x" } });
  assert.deepEqual(l.map((x) => [x.rede, x.rotulo]), [["instagram", "@lianorte"], ["site", "lia.com.br"]]);
  assert.deepEqual(linksDoSobre({ links: {} }), []);
});

test("Tocar do perfil (#428): artista toca as faixas; só playlister, a playlist em alta; só ouvinte, as mais ouvidas", () => {
  const f = (id: string) => ({ id });
  const porId = new Map(["a", "b", "c", "d"].map((id) => [id, f(id)]));
  const playlists = [{ escutas: 3, faixas: ["a", "x"] }, { escutas: 9, faixas: ["c", "b", "c"] }];
  assert.deepEqual(filaDoTocar({ artista: [f("d")], playlists, ouvidas: [f("a")], porId }), [f("d")]);
  assert.deepEqual(filaDoTocar({ artista: [], playlists, ouvidas: [f("a")], porId }), [f("c"), f("b")]);
  // Sem escutas: a primeira da vitrine; playlist só com faixas fora do catálogo não conta.
  assert.deepEqual(filaDoTocar({ artista: [], playlists: [{ escutas: 0, faixas: ["x"] }, { escutas: 0, faixas: ["b"] }, { escutas: 0, faixas: ["a"] }], ouvidas: [], porId }), [f("b")]);
  assert.deepEqual(filaDoTocar({ artista: [], playlists: [], ouvidas: [f("a"), f("b")], porId }), [f("a"), f("b")]);
  assert.deepEqual(filaDoTocar({ artista: [], playlists: [], ouvidas: [], porId }), []);
});

test("prova social do playlister: escutas geradas, zero some", () => {
  assert.equal(textoEscutasGeradas(0), null);
  assert.equal(textoEscutasGeradas(1), "1 escuta gerada");
  assert.equal(textoEscutasGeradas(1904), "1.904 escutas geradas");
});
