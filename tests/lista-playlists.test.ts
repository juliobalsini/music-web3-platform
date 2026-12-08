import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filtrarPlaylists, subtituloPlaylist } from "../lib/playlists/lista.ts";

describe("lista de playlists com capinha (#338)", () => {
  const l = [{ is_public: true }, { is_public: false }, { is_public: true }];
  it("filtra por estado", () => {
    assert.equal(filtrarPlaylists(l, "todas").length, 3);
    assert.equal(filtrarPlaylists(l, "publicadas").length, 2);
    assert.equal(filtrarPlaylists(l, "rascunhos").length, 1);
  });
  it("monta o subtítulo", () => {
    assert.equal(subtituloPlaylist(true, 5), "Publicada · 5 faixas");
    assert.equal(subtituloPlaylist(true, 1), "Publicada · 1 faixa");
    assert.equal(subtituloPlaylist(false, 0), "Rascunho");
    assert.equal(subtituloPlaylist(false, 2), "Rascunho · 2 faixas");
  });
});
