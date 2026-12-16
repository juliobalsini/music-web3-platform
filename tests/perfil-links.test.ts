import assert from "node:assert/strict";
import test from "node:test";

import { adicionarLink, MAX_LINKS, moverLink, reconhecerLink } from "../lib/perfil/links.ts";

test("reconhecerLink: @ vira Instagram por padrão ou a rede pedida", () => {
  assert.deepEqual(reconhecerLink(" @lia.norte "), { rede: "instagram", url: "https://instagram.com/lia.norte", rotulo: "@lia.norte" });
  assert.equal(reconhecerLink("@lia", "tiktok")?.url, "https://www.tiktok.com/@lia");
  assert.equal(reconhecerLink("@li a"), null);
  assert.equal(reconhecerLink("@"), null);
});

test("reconhecerLink: redes por URL, com e sem esquema", () => {
  assert.deepEqual(reconhecerLink("instagram.com/lianorte/"), { rede: "instagram", url: "https://instagram.com/lianorte/", rotulo: "@lianorte" });
  assert.equal(reconhecerLink("https://www.youtube.com/@LiaNorte")?.rotulo, "@LiaNorte");
  assert.equal(reconhecerLink("https://youtu.be/abc123")?.rotulo, "YouTube");
  assert.equal(reconhecerLink("https://open.spotify.com/artist/123")?.rede, "spotify");
  assert.equal(reconhecerLink("https://www.tiktok.com/@lia")?.rotulo, "@lia");
  assert.equal(reconhecerLink("soundcloud.com/lianorte")?.rede, "soundcloud");
  assert.deepEqual(reconhecerLink("https://lianorte.bandcamp.com/album/x"), { rede: "bandcamp", url: "https://lianorte.bandcamp.com/album/x", rotulo: "lianorte" });
  assert.deepEqual(reconhecerLink("lianorte.com.br"), { rede: "site", url: "https://lianorte.com.br/", rotulo: "lianorte.com.br" });
});

test("reconhecerLink: recusa http, credenciais, host sem ponto e lixo", () => {
  assert.equal(reconhecerLink("http://instagram.com/lia"), null);
  assert.equal(reconhecerLink("https://a:b@site.com"), null);
  assert.equal(reconhecerLink("localhost"), null);
  assert.equal(reconhecerLink("javascript:alert(1)"), null);
  assert.equal(reconhecerLink(""), null);
  assert.equal(reconhecerLink(`https://site.com/${"x".repeat(200)}`), null);
});

test("adicionarLink e moverLink: sem repetir, até 6, reordena", () => {
  const a = reconhecerLink("@a")!;
  const b = reconhecerLink("site-b.com")!;
  assert.equal(adicionarLink([a], a).length, 1);
  const cheia = Array.from({ length: MAX_LINKS }, (_, i) => reconhecerLink(`s${i}.com`)!);
  assert.equal(adicionarLink(cheia, a).length, MAX_LINKS);
  assert.deepEqual(moverLink([a, b], 1, 0), [b, a]);
  assert.deepEqual(moverLink([a, b], 5, 0), [a, b]);
});
