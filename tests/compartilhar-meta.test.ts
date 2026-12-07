import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { metaCompartilhavel } from "../lib/compartilhar/meta.ts";

describe("metaCompartilhavel", () => {
  it("monta og e twitter com imagem estática, url e card grande", () => {
    const m = metaCompartilhavel({ titulo: "Mar · Ana", caminho: "/album/x", tipo: "music.album" });
    assert.equal(m.title, "Mar · Ana · radioOn");
    assert.equal(m.openGraph?.url, "/album/x");
    assert.equal(m.openGraph?.siteName, "radioOn");
    assert.equal((m.twitter as { card: string }).card, "summary_large_image");
  });
});
