import assert from "node:assert/strict";
import test from "node:test";

import { parseLink, parseSobreForm, parseTexto, sobreDaLinha, sobreVazio } from "../lib/perfil/sobre.ts";

const form = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });

test("parseTexto: apara, vazio vira null, limite", () => {
  assert.equal(parseTexto("  oi  ", 10), "oi");
  assert.equal(parseTexto("   ", 10), null);
  assert.equal(parseTexto("x".repeat(11), 10), undefined);
});

test("parseLink: https, domínio da rede, sem credenciais", () => {
  assert.equal(parseLink("instagram.com/lia", ["instagram.com"]), "https://instagram.com/lia");
  assert.equal(parseLink("https://www.youtube.com/@lia", ["youtube.com", "youtu.be"]), "https://www.youtube.com/@lia");
  assert.equal(parseLink("http://instagram.com/lia", ["instagram.com"]), undefined);
  assert.equal(parseLink("https://evil.com/instagram.com", ["instagram.com"]), undefined);
  assert.equal(parseLink("javascript:alert(1)", []), undefined);
  assert.equal(parseLink("https://u:p@site.com", []), undefined);
  assert.equal(parseLink("", []), null);
  assert.equal(parseLink("https://lia.art", []), "https://lia.art/");
});

test("parseSobreForm e sobreDaLinha", () => {
  const r = parseSobreForm(form({ sobre: "Bio", cidade: "Santos", pais: "Brasil", link_spotify: "open.spotify.com/artist/1" }));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.valor.links.spotify, "https://open.spotify.com/artist/1");
  assert.equal(parseSobreForm(form({ link_instagram: "https://x.com/a" })).ok, false);
  assert.ok(sobreVazio(sobreDaLinha(null)));
  assert.equal(sobreDaLinha({ cidade: " Rio ", link_site: "http://x.com" }).links.site, undefined);
});
