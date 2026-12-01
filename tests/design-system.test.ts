import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";

import { fatiasDoGrafico } from "../lib/ds.ts";

describe("design system", () => {
  it("fatias do gráfico circular somam 100% e ignoram valores inválidos", () => {
    const f = fatiasDoGrafico([{ rotulo: "a", valor: 1 }, { rotulo: "b", valor: 3 }, { rotulo: "c", valor: 0 }, { rotulo: "d", valor: NaN }]);
    assert.equal(f.length, 2);
    assert.equal(f[0].frac + f[1].frac, 1);
    assert.equal(f[1].inicio, 0.25);
    assert.deepEqual(fatiasDoGrafico([]), []);
  });
  it("temas Original, Grafite e Azul On com paleta completa; âmbar fixo; movimento reduzido tratado", () => {
    const css = readFileSync("app/globals.css", "utf8");
    assert.doesNotMatch(css, /data-tema="claro"/);
    assert.doesNotMatch(css, /data-destaque=/);
    // Cada tema (e a prévia dele em Configurações) redefine fundo, superfícies, bordas, textos e o texto sobre o âmbar.
    for (const t of ["grafite", "azul"]) {
      const bloco = css.slice(css.indexOf(`:root[data-tema="${t}"]`));
      const corpo = bloco.slice(0, bloco.indexOf("}"));
      assert.ok(corpo.includes(`[data-tema-previa="${t}"]`), t);
      for (const tk of ["--ds-bg:", "--ds-bg-2:", "--ds-surface:", "--ds-surface-2:", "--ds-texto:", "--ds-texto-2:", "--ds-borda:", "--ds-sobre-destaque:"]) assert.ok(corpo.includes(tk), `${t} ${tk}`);
      assert.ok(!corpo.includes("--ds-destaque:"), `${t}: âmbar fixo`);
    }
    assert.match(css, /--ds-destaque: #e89a3c/);
    assert.match(css, /--color-brand: var\(--ds-destaque\)/);
    for (const t of ["tinta: var(--ds-texto)", "fundo: var(--ds-bg)", "fundo-2: var(--ds-bg-2)", "sobre-destaque: var(--ds-sobre-destaque)", "night-900: var(--ds-bg)"]) {
      assert.ok(css.includes(`--color-${t}`), t);
    }
    assert.match(css, /\.tema-escuro \{/);
    assert.match(css, /:root\[data-movimento="reduzido"\]/);
    assert.match(css, /:root\[data-texto="maior"\]/);
    assert.match(css, /prefers-reduced-motion: reduce/);
  });
});
