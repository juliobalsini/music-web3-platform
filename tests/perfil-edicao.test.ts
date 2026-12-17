import assert from "node:assert/strict";
import test from "node:test";

import { faltasDoPerfil, parseLocal, textoLocal, validarCampo } from "../lib/perfil/edicao.ts";
import { linksDaLinha, parseLinks } from "../lib/perfil/links.ts";

test("parseLocal: a última vírgula separa o país; sem vírgula, só a cidade", () => {
  assert.deepEqual(parseLocal("Recife, Brasil"), { cidade: "Recife", pais: "Brasil" });
  assert.deepEqual(parseLocal("São Paulo, SP, Brasil"), { cidade: "São Paulo, SP", pais: "Brasil" });
  assert.deepEqual(parseLocal("Lisboa"), { cidade: "Lisboa", pais: null });
  assert.deepEqual(parseLocal("  "), { cidade: null, pais: null });
  assert.equal(parseLocal("x".repeat(61)), undefined);
  assert.equal(textoLocal("Recife", "Brasil"), "Recife, Brasil");
  assert.equal(textoLocal(null, "Brasil"), "Brasil");
});

test("validarCampo: grava só a coluna do campo, validada", () => {
  assert.deepEqual(validarCampo("nome", "  Lia   Norte "), { ok: true, gravar: { display_name: "Lia Norte" } });
  assert.equal(validarCampo("nome", "").ok, false);
  assert.deepEqual(validarCampo("frase", ""), { ok: true, gravar: { bio: null } });
  assert.equal(validarCampo("frase", "x".repeat(141)).ok, false);
  assert.deepEqual(validarCampo("local", "Recife, Brasil"), { ok: true, gravar: { cidade: "Recife", pais: "Brasil" } });
  assert.deepEqual(validarCampo("moods", ["Noturno", "praia", "noturno"]), { ok: true, gravar: { moods: ["noturno", "praia"] } });
  assert.equal(validarCampo("moods", ["a", "b", "c", "d", "e", "f"]).ok, false);
  assert.equal(validarCampo("moods", "noturno").ok, false);
  assert.deepEqual(validarCampo("links", ["@lia", "lia.bandcamp.com"]), { ok: true, gravar: { links: ["https://instagram.com/lia", "https://lia.bandcamp.com/"] } });
  assert.equal(validarCampo("links", ["http://inseguro.com"]).ok, false);
  assert.equal(validarCampo("role", "artist").ok, false);
  assert.equal(validarCampo("avatar_url", "https://x.com/a.png").ok, false);
});

test("parseLinks: até 6, sem repetidos, inválido recusa tudo", () => {
  assert.deepEqual(parseLinks(["instagram.com/lia", "https://instagram.com/lia"]), ["https://instagram.com/lia"]);
  assert.equal(parseLinks(Array.from({ length: 7 }, (_, i) => `site${i}.com`)), undefined);
  assert.equal(parseLinks(["ok.com", 3]), undefined);
  assert.equal(parseLinks("ok.com"), undefined);
  assert.deepEqual(parseLinks([]), []);
});

test("linksDaLinha: jsonb da coluna → links reconhecidos na ordem; lixo some", () => {
  const l = linksDaLinha(["https://open.spotify.com/artist/x", 5, "javascript:alert(1)", "https://instagram.com/lia"]);
  assert.deepEqual(l.map((x) => x.rede), ["spotify", "instagram"]);
  assert.deepEqual(linksDaLinha(null), []);
  assert.deepEqual(linksDaLinha({ a: 1 }), []);
});

test("faltasDoPerfil: ícones só do que falta", () => {
  assert.deepEqual(faltasDoPerfil({ foto: false, frase: "", local: " ", links: 0, sobre: "" }), ["foto", "frase", "local", "links", "sobre"]);
  assert.deepEqual(faltasDoPerfil({ foto: true, frase: "oi", local: "Recife", links: 2, sobre: "x" }), []);
});
