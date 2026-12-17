import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { abaVizinha, acoesMinhaRadio, destinoFiltroAntigo, direcaoDoGesto, lerAba } from "../lib/menu.ts";

describe("acoesMinhaRadio", () => {
  it("artista envia música", () => {
    assert.deepEqual(acoesMinhaRadio("artist").map((i) => i.href), ["/enviar"]);
  });
  it("playlister vai às playlists", () => {
    assert.deepEqual(acoesMinhaRadio("curator").map((i) => i.href), ["/curador"]);
  });
  it("sem tela de escolher perfil (#398): sem papel ou ouvinte não têm atalho", () => {
    assert.deepEqual(acoesMinhaRadio(null), []);
    assert.deepEqual(acoesMinhaRadio("listener"), []);
  });
});

describe("abas da Rádio", () => {
  it("valores inválidos caem no padrão", () => {
    assert.equal(lerAba("xyz"), null);
    assert.equal(lerAba("alta"), "alta");
  });
});

describe("links antigos dos chips e gesto entre abas", () => {
  it("?f= antigo vai para o Explorar (#432); sem filtro fica na Rádio", () => {
    assert.equal(destinoFiltroAntigo("faixas"), "/explorar#todas-as-faixas");
    assert.equal(destinoFiltroAntigo(["albuns"]), "/explorar#albuns");
    assert.equal(destinoFiltroAntigo("playlists"), "/explorar");
    assert.equal(destinoFiltroAntigo("tudo"), null);
    assert.equal(destinoFiltroAntigo(undefined), null);
  });
  it("aba vizinha não dá a volta", () => {
    assert.equal(abaVizinha("descobertas", 1), "alta");
    assert.equal(abaVizinha("descobertas", -1), "descobertas");
    assert.equal(abaVizinha("novidades", 1), "novidades");
  });
  it("gesto: horizontal e longo o bastante", () => {
    assert.equal(direcaoDoGesto(-80, 5), 1);
    assert.equal(direcaoDoGesto(80, 5), -1);
    assert.equal(direcaoDoGesto(-20, 0), 0);
    assert.equal(direcaoDoGesto(-80, 70), 0);
  });
});
