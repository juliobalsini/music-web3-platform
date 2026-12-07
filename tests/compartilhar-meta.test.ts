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

describe("imagem og", () => {
  it("usa o cartão da marca em jpeg 1200x630 com url", async () => {
    const { IMAGEM_OG } = await import("../lib/compartilhar/meta.ts");
    assert.equal(IMAGEM_OG.url, "/og.jpg");
    const m = metaCompartilhavel({ titulo: "X", caminho: "/playlist/1" });
    const imgs = m.openGraph?.images as { url: string; width: number; height: number }[];
    assert.deepEqual([imgs[0].url, imgs[0].width, imgs[0].height], ["/og.jpg", 1200, 630]);
  });
});
