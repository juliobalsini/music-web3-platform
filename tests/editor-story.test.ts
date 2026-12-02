import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ALTURA,
  corSobre,
  ehImagemDoEditor,
  FUNDOS,
  gestoDoisDedos,
  girarIndice,
  LARGURA,
  limitarEscala,
  montarBloco,
  naLixeira,
  quebrarLinhas,
  resumoDosTextos,
  textoExibido,
  ESCALA_MAX,
  ESCALA_MIN,
} from "../lib/stories/editor.ts";

const medir = (s: string) => s.length * 10;

describe("editor de story (#249)", () => {
  it("fundos: 3 tons dos temas + 5 gradientes; deslizar é circular", () => {
    assert.equal(FUNDOS.length, 8);
    assert.deepEqual(FUNDOS.slice(0, 3).map((f) => f.cores.length), [1, 1, 1]);
    assert.ok(FUNDOS.slice(3).every((f) => f.cores.length >= 2));
    assert.equal(girarIndice(7, 1, 8), 0);
    assert.equal(girarIndice(0, -1, 8), 7);
  });

  it("quebra por palavras, mantém Enter e não corta palavra longa", () => {
    assert.deepEqual(quebrarLinhas("aa bb cc", medir, 50), ["aa bb", "cc"]);
    assert.deepEqual(quebrarLinhas("um\n\ndois", medir, 500), ["um", "", "dois"]);
    assert.deepEqual(quebrarLinhas("palavramuitolonga x", medir, 50), ["palavramuitolonga", "x"]);
  });

  it("bloco: linhas centradas, à esquerda ou à direita em volta do centro", () => {
    const c = montarBloco("aaaa\nbb", "center", medir);
    assert.equal(c.largura, 40);
    assert.deepEqual(c.linhas.map((l) => l.x), [-20, -10]);
    assert.ok(Math.abs(c.linhas[0].y + c.altura / 2) < 1e-9);
    assert.deepEqual(montarBloco("aaaa\nbb", "left", medir).linhas.map((l) => l.x), [-20, -20]);
    assert.deepEqual(montarBloco("aaaa\nbb", "right", medir).linhas.map((l) => l.x), [-20, 0]);
  });

  it("estilo Forte em caixa alta; cor sobre destaque com contraste", () => {
    assert.equal(textoExibido({ texto: "ação", estilo: "forte" }), "AÇÃO");
    assert.equal(textoExibido({ texto: "ação", estilo: "classica" }), "ação");
    assert.equal(corSobre("#ffffff"), "#00112a");
    assert.equal(corSobre("#f4b562"), "#00112a");
    assert.equal(corSobre("#00112a"), "#ffffff");
  });

  it("pinça e giro com dois dedos, com escala limitada", () => {
    const r = gestoDoisDedos([{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 0, y: 0 }, { x: 0, y: 200 }], { escala: 1, rotacao: 0 });
    assert.equal(r.escala, 2);
    assert.ok(Math.abs(r.rotacao - Math.PI / 2) < 1e-9);
    assert.equal(limitarEscala(99), ESCALA_MAX);
    assert.equal(limitarEscala(0), ESCALA_MIN);
  });

  it("lixeira só na faixa de baixo; imagem do editor tem 1080 × 1920", () => {
    assert.equal(naLixeira(ALTURA - 10), true);
    assert.equal(naLixeira(ALTURA / 2), false);
    assert.equal(ehImagemDoEditor(LARGURA, ALTURA), true);
    assert.equal(ehImagemDoEditor(608, 1080), false);
  });

  it("resumo para leitores de tela: de cima para baixo, sem vazios, até 280", () => {
    assert.equal(resumoDosTextos([{ texto: "embaixo", y: 900 }, { texto: " em  cima ", y: 100 }, { texto: " ", y: 50 }]), "em cima · embaixo");
    assert.equal(resumoDosTextos([]), null);
    const longo = resumoDosTextos([{ texto: "x".repeat(400), y: 0 }]);
    assert.equal(longo?.length, 280);
    assert.ok(longo?.endsWith("…"));
  });
});

describe("editor de story: foto e filtros (#249, fatia 2)", () => {
  it("5 filtros na ordem do pedido, com matriz 4 × 5", async () => {
    const { FILTROS } = await import("../lib/stories/editor.ts");
    assert.deepEqual(FILTROS.map((f) => f.nome), ["Original", "P&B", "Quente", "Frio", "Vintage"]);
    assert.ok(FILTROS.every((f) => f.matriz.length === 20));
  });

  it("aplicarMatriz: Original não muda; P&B iguala canais; transparente fica intacto", async () => {
    const { aplicarMatriz, filtroDe } = await import("../lib/stories/editor.ts");
    const px = new Uint8ClampedArray([200, 100, 50, 255, 9, 9, 9, 0]);
    aplicarMatriz(px, filtroDe("original").matriz);
    assert.deepEqual([...px], [200, 100, 50, 255, 9, 9, 9, 0]);
    aplicarMatriz(px, filtroDe("pb").matriz);
    assert.equal(px[0], px[1]);
    assert.equal(px[1], px[2]);
    assert.deepEqual([...px.slice(4)], [9, 9, 9, 0]);
  });

  it("Quente puxa para o vermelho e Frio para o azul", async () => {
    const { aplicarMatriz, filtroDe } = await import("../lib/stories/editor.ts");
    const q = new Uint8ClampedArray([128, 128, 128, 255]);
    aplicarMatriz(q, filtroDe("quente").matriz);
    assert.ok(q[0] > q[2]);
    const f = new Uint8ClampedArray([128, 128, 128, 255]);
    aplicarMatriz(f, filtroDe("frio").matriz);
    assert.ok(f[2] > f[0]);
  });

  it("fotoInicial: inteira e centrada no palco", async () => {
    const { fotoInicial } = await import("../lib/stories/editor.ts");
    const retrato = fotoInicial(3000, 4000);
    assert.equal(retrato.largura, LARGURA);
    assert.equal(retrato.altura, 1440);
    assert.deepEqual([retrato.x, retrato.y], [LARGURA / 2, ALTURA / 2]);
    const paisagem = fotoInicial(4000, 3000);
    assert.equal(paisagem.largura, LARGURA);
    const alta = fotoInicial(1000, 4000);
    assert.equal(alta.altura, ALTURA);
    assert.equal(alta.filtro, "original");
  });
});
