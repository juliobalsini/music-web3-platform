import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_STORIES_POR_VEZ, mesmoTitulo, montarDestaques, parseDestaque, type LinhaDestaque } from "../lib/stories/destaques.ts";
import type { Story } from "../lib/stories/rules.ts";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const story = (n: number): Story => ({
  id: uuid(n), authorId: uuid(900), authorName: "Lia", isPlatform: false, body: `s${n}`, hasImage: false, trackId: null, clipStart: null, createdAt: "2026-12-01T00:00:00Z",
});

describe("parseDestaque (#271)", () => {
  it("aceita nome de 1 a 30 letras e stories únicos", () => {
    const r = parseDestaque("  Bastidores   do show ", [uuid(1), uuid(2)]);
    assert.deepEqual(r, { ok: true, value: { titulo: "Bastidores do show", storyIds: [uuid(1), uuid(2)] } });
  });
  it("recusa nome vazio, longo demais ou sem stories", () => {
    assert.equal(parseDestaque("   ", [uuid(1)]).ok, false);
    assert.equal(parseDestaque("x".repeat(31), [uuid(1)]).ok, false);
    assert.equal(parseDestaque("Show", []).ok, false);
    assert.equal(parseDestaque("Show", "nada").ok, false);
  });
  it("recusa id que não é uuid e repetido (o servidor confere a autoria depois)", () => {
    assert.equal(parseDestaque("Show", [uuid(1), "1; drop"]).ok, false);
    assert.equal(parseDestaque("Show", [uuid(1), uuid(1)]).ok, false);
  });
  it("limita os stories por vez", () => {
    const muitos = Array.from({ length: MAX_STORIES_POR_VEZ + 1 }, (_, i) => uuid(i + 1));
    assert.equal(parseDestaque("Show", muitos).ok, false);
  });
});

describe("mesmoTitulo", () => {
  it("ignora maiúsculas e espaços", () => {
    assert.equal(mesmoTitulo(" Bastidores ", "bastidores"), true);
    assert.equal(mesmoTitulo("Turnê", "Turne"), false);
  });
});

describe("montarDestaques", () => {
  const linhas: LinhaDestaque[] = [
    { id: "b", title: "Turnê", position: 1, story_highlight_items: [{ story_id: uuid(3), position: 0 }] },
    { id: "a", title: "Bastidores", position: 0, story_highlight_items: [{ story_id: uuid(2), position: 1 }, { story_id: uuid(1), position: 0 }] },
    { id: "c", title: "Oculto", position: 2, story_highlight_items: [{ story_id: uuid(9), position: 0 }] },
  ];
  it("ordena destaques e stories pela posição e some com destaque sem story visível", () => {
    const mapa = new Map([1, 2, 3].map((n) => [uuid(n), story(n)]));
    const r = montarDestaques(linhas, mapa);
    assert.deepEqual(r.map((d) => d.titulo), ["Bastidores", "Turnê"]);
    assert.deepEqual(r[0].stories.map((s) => s.id), [uuid(1), uuid(2)]);
  });
  it("pula story apagado ou oculto (fora do mapa)", () => {
    const r = montarDestaques(linhas, new Map([[uuid(2), story(2)]]));
    assert.deepEqual(r.map((d) => [d.titulo, d.stories.length]), [["Bastidores", 1]]);
  });
});
