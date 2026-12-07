import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { playlistsEmDestaque, quemFaz } from "../lib/playlists/vitrine.ts";

const pl = (id: string, createdAt: string, trackCount = 5, curatorId = "c" + id) => ({ id, curatorId, curator: "Cur " + id, trackCount, createdAt });

describe("Vitrine (#338) — Quem faz a radioOn", () => {
  it("junta artistas e playlisters, por atividade; quem é os dois vira Artista", () => {
    const r = quemFaz(
      [
        { artistId: "a1", artistName: "Ana", createdAt: "2026-12-01" },
        { artistId: "a1", artistName: "Ana", createdAt: "2026-12-05" },
        { artistId: "a2", artistName: "Bia", createdAt: "2026-11-01" },
      ],
      [pl("1", "2026-12-06", 3, "p1"), pl("2", "2026-12-07", 4, "a2"), pl("3", "2026-12-08", 0, "p3")],
    );
    assert.deepEqual(r.map((p) => [p.id, p.papel]), [["a2", "artista"], ["p1", "playlister"], ["a1", "artista"]]);
  });
});

describe("Vitrine (#338) — Playlists em destaque", () => {
  it("tema primeiro, depois recentes e mais salvas; sem repetir; só com o mínimo", () => {
    const a = pl("a", "2026-12-01"), b = pl("b", "2026-12-05"), c = pl("c", "2026-12-03"), d = pl("d", "2026-12-06", 2);
    assert.deepEqual(playlistsEmDestaque([c], [a, b, c, d], [a], 5).map((p) => p.id), ["c", "b", "a"]);
  });
});
