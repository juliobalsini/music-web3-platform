import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { abaInicialPublica, abasPublicas, escutasDaPlaylist, lerAba } from "../lib/perfil/abas.ts";
import { mesclar, sanear } from "../lib/preferencias/rules.ts";
import { ordenarPorGostos, type Selecao } from "../lib/radio/home.ts";

describe("perfil com identidades (#231): abas", () => {
  it("lê ?aba= e o aparelho; 'voce' antigo vira Ouvinte; desconhecido → null", () => {
    assert.equal(lerAba("artista"), "artista");
    assert.equal(lerAba(["playlister", "x"]), "playlister");
    assert.equal(lerAba("voce"), "ouvinte");
    assert.equal(lerAba("admin"), null);
    assert.equal(lerAba(undefined), null);
    assert.equal(lerAba("artista", ["ouvinte"]), null);
  });
  it("perfil público: só abas com conteúdo público, nunca vazia", () => {
    assert.deepEqual(abasPublicas({ ouvinte: 0, artista: 2, playlister: 0 }), ["artista"]);
    assert.deepEqual(abasPublicas({ ouvinte: 3, artista: 2, playlister: 1 }), ["ouvinte", "artista", "playlister"]);
    assert.deepEqual(abasPublicas({ ouvinte: 0, artista: 0, playlister: 0 }), []);
  });
  it("aba inicial pública: a pedida, senão Artista > Playlister > Ouvinte", () => {
    assert.equal(abaInicialPublica(["ouvinte", "artista", "playlister"], undefined), "artista");
    assert.equal(abaInicialPublica(["ouvinte", "playlister"], "artista"), "playlister");
    assert.equal(abaInicialPublica(["ouvinte", "artista"], "ouvinte"), "ouvinte");
    assert.equal(abaInicialPublica([], "ouvinte"), null);
  });
  it("escutas da playlist somam as das faixas", () => {
    assert.equal(escutasDaPlaylist(["a", "b", "z"], new Map([["a", 3], ["b", 4]])), 7);
  });
});

describe("perfil de ouvinte: climas e modo descoberta", () => {
  it("padrão equilibrado, sem climas", () => {
    const p = mesclar();
    assert.deepEqual(p.climas, []);
    assert.equal(p.descoberta, "equilibrio");
  });
  it("saneia climas (lista fixa, sem repetição, até 3) e descoberta (só da lista)", () => {
    assert.deepEqual(sanear({ climas: ["chuva", "chuva", "xx", "foco", "pista", "domingo"], descoberta: "novo" }), { climas: ["chuva", "foco", "pista"], descoberta: "novo" });
    assert.deepEqual(sanear({ climas: "chuva", descoberta: "sempre" }), {});
  });
  it("Home: climas preferidos sobem depois dos gêneros", () => {
    const s = (id: string, tipo: Selecao["tipo"]): Selecao => ({ id: `radioon-${id}`, title: id, tipo, faixas: ["f"] });
    const lista = [s("novidades", "novidades"), s("genero-rock", "genero"), s("genero-mpb", "genero"), s("clima-foco", "clima"), s("clima-chuva", "clima")];
    const r = ordenarPorGostos(lista, ["mpb"], ["chuva"]).map((x) => x.title);
    assert.deepEqual(r, ["novidades", "genero-mpb", "clima-chuva", "genero-rock", "clima-foco"]);
    assert.equal(ordenarPorGostos(lista, [], []), lista);
  });
});
