import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ajusteAtivo, BANDAS, curvaEq, CURVAS, ehPlano, FREQS_EQ, limitarDb, PLANO, PREDEFINICOES, salvarPersonalizado, sanearSalvos, textoDb } from "../lib/player/eq.ts";

describe("equalizador ao vivo (#232)", () => {
  it("10 bandas no padrão clássico", () => {
    assert.deepEqual([...FREQS_EQ], [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000]);
  });
  it("predefinições: 10 ganhos moderados e pré ≤ 0; só Noite comprime; Padrão é plano", () => {
    for (const p of PREDEFINICOES) {
      const c = CURVAS[p];
      assert.equal(c.ganhos.length, BANDAS);
      assert.ok(c.ganhos.every((g) => g >= -6 && g <= 6), p);
      assert.ok(c.pre <= 0);
    }
    assert.deepEqual(PREDEFINICOES.filter((p) => CURVAS[p].compressao), ["noite"]);
    assert.ok(ehPlano(ajusteAtivo("padrao", PLANO)));
    assert.ok(!ehPlano(ajusteAtivo("noite", PLANO)));
  });
  it("manual usa a curva guardada", () => {
    const m = { pre: -1, ganhos: [1, 0, 0, 0, 0, 0, 0, 0, 0, 2] };
    assert.deepEqual(ajusteAtivo("manual", m), { ...m, compressao: false });
  });
  it("limita a ±12 dB em passos de 0,5", () => {
    assert.equal(limitarDb(3.3), 3.5);
    assert.equal(limitarDb(-40), -12);
  });
  it("personalizados: até 3, nome único substitui, 4º recusado", () => {
    let l = salvarPersonalizado([], "Carro", PLANO)!;
    l = salvarPersonalizado(l, "Fone", PLANO)!;
    l = salvarPersonalizado(l, "Sala", PLANO)!;
    assert.equal(salvarPersonalizado(l, "Quarto", PLANO), null);
    const trocado = salvarPersonalizado(l, " carro ", { pre: 0, ganhos: new Array(10).fill(2) })!;
    assert.equal(trocado.length, 3);
    assert.equal(trocado[0].ganhos[0], 2);
    assert.equal(salvarPersonalizado(l, "   ", PLANO), null);
    assert.equal(sanearSalvos([{ nome: "A", ...PLANO }, { nome: "a", ...PLANO }, { nome: "B", pre: 0, ganhos: [1] }])!.length, 1);
  });
  it("curva para desenhar: plana em 0; reforço do grave aparece à esquerda", () => {
    assert.ok(curvaEq(PLANO).every((p) => p.db === 0));
    const c = curvaEq(CURVAS.graves);
    assert.ok(c[0].db > 2 && c.at(-1)!.db < 0);
  });
  it("texto para leitor de tela", () => {
    assert.equal(textoDb(3), "+3 dB");
    assert.equal(textoDb(-1.5), "−1,5 dB");
    assert.equal(textoDb(0), "0 dB");
  });
});
