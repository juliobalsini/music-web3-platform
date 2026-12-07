import assert from "node:assert/strict";
import test from "node:test";

import {
  faixaOucaPrimeiro,
  generosDoArtista,
  identidadeDaLinha,
  lancamentos,
  ligarReferencias,
  listaTexto,
  parseIdentidadeForm,
  playlistsDoPerfil,
  populares,
} from "../lib/perfil/identidade.ts";

const form = (o: Record<string, string | string[]>) => ({
  get: (k: string) => (Array.isArray(o[k]) ? (o[k] as string[])[0] : (o[k] ?? null)),
  getAll: (k: string) => (Array.isArray(o[k]) ? (o[k] as string[]) : o[k] != null ? [o[k]] : []),
});
const ID = "11111111-2222-3333-4444-555555555555";

test("listaTexto: vírgulas, repetidos, limite e caracteres de controle", () => {
  assert.deepEqual(listaTexto(["a, B", "b", " c "], 5), ["a", "B", "c"]);
  assert.deepEqual(listaTexto(["<x>"], 5), ["x"]);
  assert.equal(listaTexto(["123456"], 5), undefined);
});

test("parseIdentidadeForm: moods curados + livres até 5, Soa como e faixa", () => {
  const ok = parseIdentidadeForm(form({ moods: ["noturno", "praia"], moods_livres: "Neon, noturno", soa_como: "Lia, Caetano", ouca_primeiro: ID.toUpperCase() }));
  assert.ok(ok.ok);
  if (ok.ok) assert.deepEqual(ok.valor, { moods: ["noturno", "praia", "neon"], soaComo: ["Lia", "Caetano"], oucaPrimeiro: ID });
  assert.equal(parseIdentidadeForm(form({ moods_livres: "a,b,c,d,e,f" })).ok, false);
  assert.equal(parseIdentidadeForm(form({ soa_como: "a,b,c,d,e,f" })).ok, false);
  assert.equal(parseIdentidadeForm(form({ ouca_primeiro: "x' or 1=1" })).ok, false);
  const vazio = parseIdentidadeForm(form({}));
  assert.ok(vazio.ok && vazio.valor.oucaPrimeiro === null && vazio.valor.moods.length === 0);
});

test("identidadeDaLinha tolera colunas ausentes", () => {
  assert.deepEqual(identidadeDaLinha(null), { moods: [], soaComo: [], oucaPrimeiro: null });
  assert.deepEqual(identidadeDaLinha({ moods: ["Praia", 3], ouca_primeiro: "lixo" }), { moods: ["praia"], soaComo: [], oucaPrimeiro: null });
});

test("Ouça primeiro, Populares e Lançamentos", () => {
  const f = [
    { id: "a", plays: 5, createdAt: "2026-01-01" },
    { id: "b", plays: 9, createdAt: "2026-02-01" },
    { id: "c", plays: 1, createdAt: "2026-03-01" },
  ];
  assert.equal(faixaOucaPrimeiro(f, "c")?.id, "c");
  assert.equal(faixaOucaPrimeiro(f, "sumiu")?.id, "b");
  assert.equal(faixaOucaPrimeiro([], null), null);
  assert.deepEqual(populares(f, "b").map((x) => x.id), ["a", "c"]);
  assert.deepEqual(lancamentos(f, "b").map((x) => x.id), ["c", "a"]);
});

test("gêneros, referências com link e playlists sem rascunho", () => {
  assert.deepEqual(generosDoArtista([{ genre: "x1" }, { genre: "x2" }, { genre: "x2" }, { genre: null }]), ["x2", "x1"]);
  const r = ligarReferencias(["lia", "Outro", "Eu"], [{ id: "1", nome: "Lia" }, { id: "9", nome: "Eu" }], "9");
  assert.deepEqual(r, [{ nome: "lia", id: "1" }, { nome: "Outro", id: null }, { nome: "Eu", id: null }]);
  assert.deepEqual(playlistsDoPerfil([{ trackCount: 0 }, { trackCount: 2 }]), [{ trackCount: 2 }]);
});
