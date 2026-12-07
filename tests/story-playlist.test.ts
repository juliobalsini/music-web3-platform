import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { storiesDePlaylist } from "../lib/stories/playlist.ts";

const agora = Date.parse("2026-12-07T12:00:00Z");
const base = { curator: "Ana", curatorId: "u1", trackCount: 5, mosaico: [{ id: "t1", hasCover: true }], createdAt: "2026-12-07T08:00:00Z" };

describe("story Nova playlist", () => {
  it("gera story com capa da primeira faixa com capa", () => {
    const [s] = storiesDePlaylist([{ ...base, id: "p1", title: "Noite", mosaico: [{ id: "t0", hasCover: false }, { id: "t1", hasCover: true }] }], agora, 5);
    assert.equal(s.id, "pl-p1");
    assert.equal(s.bio?.foto, "/api/tracks/t1/capa");
    assert.equal(s.playlist?.id, "p1");
    assert.equal(s.authorName, "Ana");
  });
  it("capa própria tem prioridade", () => assert.equal(storiesDePlaylist([{ ...base, id: "p", title: "x", capaPropria: "/api/playlists/p/capa" }], agora, 5)[0].bio?.foto, "/api/playlists/p/capa"));
  it("ignora poucas faixas, antigas e sem capa", () => {
    assert.equal(storiesDePlaylist([{ ...base, id: "a", title: "x", trackCount: 4 }], agora, 5).length, 0);
    assert.equal(storiesDePlaylist([{ ...base, id: "b", title: "x", createdAt: "2026-12-06T11:00:00Z" }], agora, 5).length, 0);
    assert.equal(storiesDePlaylist([{ ...base, id: "c", title: "x", mosaico: [{ id: "t", hasCover: false }] }], agora, 5).length, 0);
    assert.equal(storiesDePlaylist([{ ...base, id: "d", title: "x", createdAt: undefined }], agora, 5).length, 0);
  });
});
