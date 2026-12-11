import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FRACAO_POUCA_AUDIENCIA, recemPublicadas, rodizioDePlaylists } from "../lib/playlists/hub.ts";
import { embaralharPonderado, gerador, pesoDaBio, sementeDaVisita } from "../lib/rodizio.ts";
import { gruposDoExplorar, linhaDaHome, storiesDeBio, type FaixaBio, type PerfilBio } from "../lib/stories/bio.ts";

const AGORA = Date.parse("2026-12-11T12:00:00Z");
const DIA = 24 * 3600 * 1000;
const dias = (n: number) => new Date(AGORA - n * DIA).toISOString();
const FOTO = "https://lh3.googleusercontent.com/a/abc=s96-c";

describe("rodízio: base", () => {
  it("mesma semente → mesma ordem; sementes diferentes variam", () => {
    const itens = Array.from({ length: 12 }, (_, i) => i);
    const a = embaralharPonderado(itens, () => 1, gerador(42));
    assert.deepEqual(a, embaralharPonderado(itens, () => 1, gerador(42)));
    const ordens = new Set(Array.from({ length: 20 }, (_, s) => embaralharPonderado(itens, () => 1, gerador(s + 1)).join(",")));
    assert.ok(ordens.size > 15);
    assert.deepEqual([...a].sort((x, y) => x - y), itens);
  });

  it("peso maior abre a lista mais vezes; peso 0 vai para o fim", () => {
    let primeiro = 0;
    for (let s = 1; s <= 400; s++) if (embaralharPonderado(["leve", "pesado"], (x) => (x === "pesado" ? 4 : 1), gerador(s))[0] === "pesado") primeiro++;
    assert.ok(primeiro > 280 && primeiro < 360, String(primeiro)); // esperado 80%
    assert.equal(embaralharPonderado(["zero", "a", "b"], (x) => (x === "zero" ? 0 : 1), gerador(7)).at(-1), "zero");
  });

  it("semente da visita muda a cada ms", () => {
    assert.notEqual(sementeDaVisita(AGORA), sementeDaVisita(AGORA + 1));
  });
});

describe("rodízio das bios (#271, item 5)", () => {
  it("peso: artista novo (≤ 14 dias) e lançamento na semana se multiplicam", () => {
    assert.equal(pesoDaBio({ createdAt: dias(30), bio: { desde: dias(90) } }, AGORA), 1);
    assert.equal(pesoDaBio({ createdAt: dias(30), bio: { desde: dias(3) } }, AGORA), 3);
    assert.equal(pesoDaBio({ createdAt: dias(2), bio: { desde: dias(90) } }, AGORA), 2);
    assert.equal(pesoDaBio({ createdAt: dias(2), bio: { desde: dias(3) } }, AGORA), 6);
    assert.equal(pesoDaBio({ createdAt: dias(2) }, AGORA), 2); // sem data de cadastro
  });

  const faixa = (id: string, artistId: string, d: number): FaixaBio => ({ id, artistId, genre: null, plays: 0, createdAt: dias(d) });
  const perfil = (id: string, desde: number): PerfilBio => ({ id, nome: `Artista ${id}`, foto: FOTO, bio: null, oculto: false, desde: dias(desde) });
  const ids = ["a", "b", "c", "d", "e", "f"];
  const bios = storiesDeBio([...ids.map((id) => perfil(id, 200)), perfil("novo", 2)], [...ids.map((id, i) => faixa(`t${i}`, id, 60)), faixa("tn", "novo", 1)]);

  it("Home: artista novo que lançou na semana abre a linha bem mais vezes que 1/7", () => {
    let primeiro = 0;
    for (let s = 1; s <= 300; s++) {
      const cards = linhaDaHome({ bios, postados: [], seguidos: new Set(), vistos: new Set(), visitante: false, agora: AGORA, semente: s });
      if (cards[0].grupo.authorId === "novo") primeiro++;
    }
    assert.ok(primeiro > 300 / 7 * 2.5, String(primeiro)); // peso 6 contra 6×1: ~50%
  });

  it("bios vistas continuam depois das não vistas; visitas diferentes trazem ordens diferentes", () => {
    const vistos = new Set([bios[0].id, bios[1].id]);
    const ordens = new Set<string>();
    for (let s = 1; s <= 10; s++) {
      const g = gruposDoExplorar({ bios, postados: [], seguidos: new Set(), vistos, agora: AGORA, semente: s });
      assert.deepEqual(new Set(g.slice(-2).map((x) => x.stories[0].id)), vistos);
      ordens.add(g.map((x) => x.authorId).join(","));
    }
    assert.ok(ordens.size > 5);
  });
});

describe("hub de playlists (#271, item 6)", () => {
  it("Recém-publicadas: só as últimas 72 h, mais nova primeiro", () => {
    const h = (n: number) => new Date(AGORA - n * 3600 * 1000).toISOString();
    const r = recemPublicadas(
      [
        { id: "velha", publicadaEm: h(73) },
        { id: "ontem", publicadaEm: h(20) },
        { id: "agora", publicadaEm: h(1) },
        { id: "futuro", publicadaEm: h(-5) },
        { id: "sem", publicadaEm: null },
      ],
      AGORA,
    );
    assert.deepEqual(r, ["agora", "ontem"]);
  });

  const grandes = Array.from({ length: 10 }, (_, i) => ({ id: `g${i}`, curatorId: `G${i}`, salvos: 50, escutas: 500 }));
  const pequenas = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, curatorId: `P${i}`, salvos: 0, escutas: 0 }));
  const audiencia = new Map<string, number>([...grandes.map((p) => [p.curatorId, 100] as const), ...pequenas.map((p) => [p.curatorId, 0] as const)]);

  it("~30% das posições ficam com playlisters de pouca audiência, sem repetir", () => {
    const r = rodizioDePlaylists([...grandes, ...pequenas], audiencia, gerador(3), { limite: 10 });
    assert.equal(r.length, 10);
    assert.equal(new Set(r).size, 10);
    const peq = r.filter((id) => id.startsWith("p")).length;
    assert.ok(peq >= Math.floor(10 * FRACAO_POUCA_AUDIENCIA), String(peq));
    assert.ok(r[3].startsWith("p") && r[6].startsWith("p") && r[9].startsWith("p"));
  });

  it("gira com a semente e respeita `excluir`", () => {
    const todas = [...grandes, ...pequenas];
    const a = rodizioDePlaylists(todas, audiencia, gerador(1));
    const b = rodizioDePlaylists(todas, audiencia, gerador(2));
    assert.notDeepEqual(a, b);
    const c = rodizioDePlaylists(todas, audiencia, gerador(1), { excluir: new Set(["g0", "p0"]) });
    assert.ok(!c.includes("g0") && !c.includes("p0"));
    assert.deepEqual(rodizioDePlaylists([], audiencia, gerador(1)), []);
    assert.equal(rodizioDePlaylists(todas.slice(0, 2), audiencia, gerador(1)).length, 2);
  });
});
