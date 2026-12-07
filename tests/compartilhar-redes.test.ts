import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { linksRedes } from "../lib/stories/viewer.ts";

describe("linksRedes (#308)", () => {
  it("monta WhatsApp, Facebook, LinkedIn e X com texto curto + URL", () => {
    const l = linksRedes("https://radioon.app/faixa/1?de=radio", "Tocando agora: A — B");
    assert.match(l.whatsapp, /^https:\/\/wa\.me\/\?text=Tocando%20agora%3A%20A%20%E2%80%94%20B%20https%3A%2F%2Fradioon\.app/);
    assert.match(l.facebook, /sharer\.php\?u=https%3A%2F%2Fradioon\.app%2Ffaixa%2F1%3Fde%3Dradio$/);
    assert.match(l.linkedin, /share-offsite\/\?url=https%3A/);
    assert.equal(l.x, "https://x.com/intent/post?text=Tocando%20agora%3A%20A%20%E2%80%94%20B&url=https%3A%2F%2Fradioon.app%2Ffaixa%2F1%3Fde%3Dradio");
  });
});
