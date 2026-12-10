import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { seusGeneros, sugestoesDosGeneros } from "../lib/biblioteca/regras.ts";

const f = (id: string, genre: string | null, extra: Partial<{ artistId: string; likes: number; plays: number; createdAt: string }> = {}) => ({
  id, genre, artistId: extra.artistId ?? "a", likes: extra.likes ?? 0, plays: extra.plays ?? 0, createdAt: extra.createdAt ?? "2026-12-01T00:00:00Z",
});

describe("seusGeneros", () => {
  const faixas = [f("1", "mpb"), f("2", "rock"), f("3", null), f("4", "mpb")];
  it("conta só escutas válidas com gênero e calcula %", () => {
    const ev = [
      { track_id: "1", is_valid: true },
      { track_id: "4", is_valid: true },
      { track_id: "2", is_valid: true },
      { track_id: "2", is_valid: false },
      { track_id: "3", is_valid: true },
      { track_id: "x", is_valid: true },
    ];
    assert.deepEqual(seusGeneros(ev, faixas), [{ id: "mpb", pct: 67 }, { id: "rock", pct: 33 }]);
  });
  it("vazio sem escutas e respeita o máximo", () => {
    assert.deepEqual(seusGeneros([], faixas), []);
    assert.equal(seusGeneros([{ track_id: "1", is_valid: true }, { track_id: "2", is_valid: true }], faixas, 1).length, 1);
  });
});

describe("sugestoesDosGeneros", () => {
  const faixas = [
    f("1", "mpb", { likes: 1 }),
    f("2", "rock", { likes: 5 }),
    f("3", "mpb", { likes: 9 }),
    f("4", "mpb", { artistId: "eu", likes: 99 }),
    f("5", "jazz", { likes: 50 }),
  ];
  it("segue a ordem dos gêneros, tira ouvidas e as próprias", () => {
    assert.deepEqual(sugestoesDosGeneros(faixas, ["mpb", "rock"], new Set(["1"]), "eu").map((x) => x.id), ["3", "2"]);
  });
  it("sem gêneros, nada", () => {
    assert.deepEqual(sugestoesDosGeneros(faixas, [], new Set(), null), []);
  });
});
