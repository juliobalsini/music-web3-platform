import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { camadaMaxima, CENA_INICIAL, encaixar, inicioSugerido, limitarPinca, MODELOS, proximoEstilo, proximoFundo, resumoDaCena, sobreLixeira, type Cena } from "../lib/stories/cena-v3.ts";

describe("editor de stories v3 (#443)", () => {
  it("tocar no fundo alterna gradiente → desfocado → marca; foto só com foto escolhida", () => {
    assert.equal(proximoFundo("gradiente", false), "desfocado");
    assert.equal(proximoFundo("desfocado", false), "marca");
    assert.equal(proximoFundo("marca", false), "gradiente");
    assert.equal(proximoFundo("marca", true), "foto");
    assert.equal(proximoFundo("foto", true), "gradiente");
    // Modelo com fundo foto e sem foto: segue o ciclo sem travar.
    assert.equal(proximoFundo("foto", false), "gradiente");
  });

  it("tocar na música alterna os 4 estilos", () => {
    assert.deepEqual([0, 1, 2, 3].map((e) => proximoEstilo(e as 0)), [1, 2, 3, 0]);
  });

  it("encaixe magnético no centro e lixeira embaixo", () => {
    assert.deepEqual(encaixar(51.5, 30), { x: 50, y: 30, cx: true, cy: false });
    assert.deepEqual(encaixar(40, 48.5), { x: 40, y: 50, cx: false, cy: true });
    assert.equal(encaixar(53, 53).cx, false);
    assert.equal(sobreLixeira(50, 92), true);
    assert.equal(sobreLixeira(10, 92), false);
    assert.equal(sobreLixeira(50, 70), false);
  });

  it("camadas: maior z em uso; resumo dos textos de cima para baixo", () => {
    const c: Cena = { ...CENA_INICIAL, textos: [{ t: " embaixo ", estilo: "limpo", x: 50, y: 80, tam: 5, z: 7 }, { t: "em cima", estilo: "forte", x: 50, y: 10, tam: 9 }] };
    assert.equal(camadaMaxima(c), 7);
    assert.equal(camadaMaxima(CENA_INICIAL), 2);
    assert.equal(camadaMaxima({ ...CENA_INICIAL, textos: [{ t: "a", estilo: "forte", x: 1, y: 1, tam: 5 }] }), 3);
    assert.equal(resumoDaCena(c), "em cima · embaixo");
    assert.equal(resumoDaCena(CENA_INICIAL), null);
    assert.equal(resumoDaCena({ ...c, textos: [{ ...c.textos[0]!, t: "x".repeat(300) }] }, 10)?.length, 10);
  });

  it("6 modelos para artistas, todos com a música", () => {
    assert.deepEqual(MODELOS.map((m) => m.nome), ["Lançamento", "Tocando agora", "Contagem regressiva", "Bastidores", "Em turnê", "Obrigado"]);
    assert.ok(MODELOS.every((m) => m.cena.musica));
  });

  it("trecho do story começa perto do refrão", () => {
    assert.equal(inicioSugerido(null), 0);
    assert.equal(inicioSugerido(20), 0);
    assert.equal(inicioSugerido(120), 30);
    assert.equal(inicioSugerido(400), 45);
  });
  it("pinça (#498): 40 % a 200 % do tamanho base; textos pela fonte", () => {
    assert.equal(limitarPinca("escala", 0.1), 0.4);
    assert.equal(limitarPinca("escala", 3), 2);
    assert.equal(limitarPinca("escala", 1.3), 1.3);
    assert.equal(limitarPinca("elemento", 2), 6.4);
    assert.equal(limitarPinca("elemento", 99), 32);
    assert.equal(limitarPinca("texto", 1), 2);
    assert.equal(limitarPinca("texto", 40), 32);
  });
});
