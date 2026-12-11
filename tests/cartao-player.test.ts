import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cartaoSvg, quebrar } from "../lib/compartilhar/cartao.ts";

describe("cartão player", () => {
  it("quebra títulos longos em no máximo 2 linhas com reticências", () => {
    const l = quebrar("Uma canção com um nome absurdamente longo que não cabe no cartão de jeito nenhum", 22, 2);
    assert.equal(l.length, 2);
    assert.ok(l[1].endsWith("…"));
    assert.ok(l.every((x) => x.length <= 22));
  });
  it("título curto não é cortado", () => assert.deepEqual(quebrar("Mar", 22, 2), ["Mar"]));
  it("palavra única gigante é cortada", () => assert.ok(quebrar("x".repeat(80), 22, 2)[0].endsWith("…")));
  it("layout por tipo", () => {
    assert.match(cartaoSvg({ tipo: "faixa", titulo: "Mar", artista: "Ana" }), /Ouça na radioOn/);
    const p = cartaoSvg({ tipo: "playlist", titulo: "Play", curador: "JB", faixas: 3, capas: ["a", "b", "c", "d"] });
    assert.match(p, /Playlist de JB · 3 faixas/);
    assert.equal((p.match(/<image /g) ?? []).length, 4);
    assert.match(cartaoSvg({ tipo: "album", titulo: "A", artista: "Ana", ano: 2024 }), /Ana · 2024/);
    const f = cartaoSvg({ tipo: "perfil", nome: "Ana", papel: "Artista", generos: ["rock", "mpb", "jazz", "samba"] });
    assert.match(f, /rock · mpb · jazz/);
    assert.doesNotMatch(f, /samba/);
    // Sem foto: a inicial do nome no círculo (capa automática); com foto, nenhuma letra solta.
    assert.match(f, /font-size="170"[^>]*>A<\/text>/);
    assert.doesNotMatch(cartaoSvg({ tipo: "perfil", nome: "Ana", papel: "Artista", foto: "data:image/png;base64,x" }), /font-size="170"/);
  });
  it("escapa texto e a marca não cita domínio", () => {
    assert.match(cartaoSvg({ tipo: "faixa", titulo: "<b>&", artista: "x" }), /&lt;b&gt;&amp;/);
    assert.doesNotMatch(cartaoSvg({ tipo: "marca" }), /radioon\.com\.br/);
  });
});
