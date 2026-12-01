import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLANO } from "../lib/player/eq.ts";
import { atributosAparencia, COR_BARRA, destinoInicio, GOSTOS_INICIO, MAX_GOSTOS, sanearGostos, confirmouExclusao, emailAnonimo, mesclar, PADRAO, parseEmail, parseNome, sanear } from "../lib/preferencias/rules.ts";

describe("Configurações — preferências", () => {
  it("padrão: som e continuidade ligados, economia desligada, perfil público, tema Original", () => {
    assert.deepEqual(PADRAO, {
      normalizar: true, continua: true, eq: "padrao", eqManual: PLANO, eqSalvos: [], somStories: true, economia: false, perfilPublico: true,
      mostrarOuvindo: true, storyBio: true, gostos: [], climas: [], descoberta: "equilibrio", tema: "original", textoMaior: false, reduzirAnimacoes: false,
    });
  });

  it("saneia: só chaves conhecidas e booleanas", () => {
    assert.deepEqual(sanear({ economia: true, continua: "não", role: "curator", __proto__: { x: 1 } }), { economia: true });
    for (const v of [null, undefined, 1, "x", [true]]) assert.deepEqual(sanear(v), {});
  });

  it("aparência: cor de destaque saiu (descartada); texto maior e animações booleanos", () => {
    assert.deepEqual(sanear({ destaque: "lilas", textoMaior: true, reduzirAnimacoes: false }), { textoMaior: true, reduzirAnimacoes: false });
    assert.deepEqual(sanear({ textoMaior: "sim" }), {});
  });

  it("aparência vira atributos de <html> (Original e desligados removem o atributo)", () => {
    assert.deepEqual(atributosAparencia(PADRAO), { "data-tema": null, "data-texto": null, "data-movimento": null });
    assert.deepEqual(atributosAparencia({ tema: "grafite", textoMaior: true, reduzirAnimacoes: true }), {
      "data-tema": "grafite", "data-texto": "maior", "data-movimento": "reduzido",
    });
    assert.equal(atributosAparencia({ tema: "azul", textoMaior: false, reduzirAnimacoes: false })["data-tema"], "azul");
  });

  it("equalizador: modos da lista; nomes antigos de 3 bandas migram; curva manual saneada", () => {
    for (const e of ["padrao", "graves", "vocal", "acustico", "rock", "eletronica", "noite", "manual"]) assert.deepEqual(sanear({ eq: e }), { eq: e });
    assert.deepEqual(sanear({ eq: "plano" }), { eq: "padrao" });
    assert.deepEqual(sanear({ eq: "voz" }), { eq: "vocal" });
    for (const v of ["bass", "GRAVES", "", 3, true, null, { grave: 12 }]) assert.deepEqual(sanear({ eq: v }), {});
    assert.deepEqual(sanear({ eqManual: { pre: -30, ganhos: [1, 2, 3, 4, 5, 6, 7, 8, 9, 13.3] } }).eqManual, { pre: -12, ganhos: [1, 2, 3, 4, 5, 6, 7, 8, 9, 12] });
    assert.deepEqual(sanear({ eqManual: { pre: 0, ganhos: [1, 2] } }), {});
  });

  it("gostos: só gêneros da lista, sem repetir, na ordem, no máx. 5; 'outro' não conta", () => {
    assert.deepEqual(sanear({ gostos: ["rock", "mpb", "rock", "xyz", 3, "outro", "jazz"] }), { gostos: ["rock", "mpb", "jazz"] });
    assert.deepEqual(sanear({ gostos: [] }), { gostos: [] });
    for (const v of ["rock", null, { 0: "rock" }, true]) assert.deepEqual(sanear({ gostos: v }), {});
    const muitos = ["rock", "mpb", "jazz", "funk", "pop", "samba", "metal"];
    assert.deepEqual(sanearGostos(muitos), muitos.slice(0, MAX_GOSTOS));
  });

  it("tema: só Original, Grafite ou Azul On; antigos (escuro, claro, auto) voltam ao Original", () => {
    for (const t of ["original", "grafite", "azul"]) assert.deepEqual(sanear({ tema: t }), { tema: t });
    for (const v of ["escuro", "claro", "auto", "dark", "", 1, true, null]) assert.deepEqual(sanear({ tema: v }), {});
    assert.equal(mesclar({ tema: "claro", destaque: "rosa" }).tema, "original");
    assert.deepEqual(COR_BARRA, { original: "#00112a", grafite: "#141416", azul: "#071a3d" });
  });

  it("mescla da esquerda para a direita (a conta vence o aparelho quando vem depois)", () => {
    const p = mesclar({ economia: true, somStories: false }, { somStories: true }, { perfilPublico: "x" });
    assert.equal(p.economia, true);
    assert.equal(p.somStories, true);
    assert.equal(p.perfilPublico, true);
  });
});

describe("Configurações — conta", () => {
  it("exclusão só com a palavra EXCLUIR", () => {
    assert.equal(confirmouExclusao(" excluir "), true);
    assert.equal(confirmouExclusao("EXCLUIR"), true);
    for (const v of ["sim", "", null, "EXCLUI", 1]) assert.equal(confirmouExclusao(v), false);
  });

  it("nome: 1–80 caracteres, espaços colapsados", () => {
    assert.equal(parseNome("  Ana   Lu "), "Ana Lu");
    assert.equal(parseNome("   "), null);
    assert.equal(parseNome("a".repeat(81)), null);
    assert.equal(parseNome(3), null);
  });

  it("e-mail: forma simples, minúsculas", () => {
    assert.equal(parseEmail(" Ana@Exemplo.com "), "ana@exemplo.com");
    for (const v of ["ana", "ana@x", "a b@x.com", "", null]) assert.equal(parseEmail(v), null);
  });

  it("e-mail substituto da conta excluída não entrega (domínio .invalid) e é único por conta", () => {
    const e = emailAnonimo("00000000-0000-4000-8000-000000000001");
    assert.match(e, /@radioon\.invalid$/);
    assert.notEqual(e, emailAnonimo("00000000-0000-4000-8000-000000000002"));
  });
});

describe("primeiro acesso (#125, item 6)", () => {
  it("pede até 3 gêneros, dentro do limite de Seus gostos", () => {
    assert.equal(GOSTOS_INICIO, 3);
    assert.ok(GOSTOS_INICIO <= MAX_GOSTOS);
  });
  it("artista vai para enviar música; ouvinte, curador ou sem papel vão para a Home", () => {
    assert.equal(destinoInicio("artist"), "/enviar");
    for (const r of ["listener", "curator", null, undefined, "x"]) assert.equal(destinoInicio(r), "/");
  });
});
