import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { derivarPapeis, nomeArtisticoValido, novaConquista, papelMaisAlto, publicaConteudo, ROTULO_PAPEL } from "../lib/identidade/papeis.ts";
import { podePublicarStory } from "../lib/stories/rules.ts";

// #398: papéis como conquistas acumuláveis, derivados no servidor.
describe("derivarPapeis", () => {
  it("conta nova é só Ouvinte", () => {
    const p = derivarPapeis({ role: "listener", faixasPublicadas: 0, playlistsPublicas: 0 });
    assert.deepEqual(p, ["ouvinte"]);
    assert.equal(ROTULO_PAPEL[papelMaisAlto(p)], "Ouvinte");
    assert.equal(publicaConteudo(p), false);
  });
  it("1ª playlist pública faz Playlister; 1ª faixa publicada faz Artista (acumula)", () => {
    assert.deepEqual(derivarPapeis({ role: "listener", faixasPublicadas: 0, playlistsPublicas: 1 }), ["ouvinte", "playlister"]);
    const ambos = derivarPapeis({ role: null, faixasPublicadas: 2, playlistsPublicas: 1 });
    assert.deepEqual(ambos, ["ouvinte", "artista", "playlister"]);
    assert.equal(papelMaisAlto(ambos), "artista");
  });
  it("papel salvo (compatibilidade) conta como conquista", () => {
    assert.equal(papelMaisAlto(derivarPapeis({ role: "artist", faixasPublicadas: 0, playlistsPublicas: 0 })), "artista");
    assert.equal(papelMaisAlto(derivarPapeis({ role: "curator", faixasPublicadas: 0, playlistsPublicas: 0 })), "playlister");
  });
  it("Artista vence Playlister em qualquer ordem; sem lista cai em Ouvinte", () => {
    assert.equal(papelMaisAlto(["playlister", "artista"]), "artista");
    assert.equal(papelMaisAlto([]), "ouvinte");
  });
});

describe("stories liberados por conquista", () => {
  it("ouvinte com playlist pública publica story; só ouvinte não", () => {
    assert.equal(podePublicarStory("listener", "u", [], ["ouvinte", "playlister"]).pode, true);
    assert.equal(podePublicarStory("listener", "u", [], ["ouvinte", "artista"]).pode, true);
    assert.equal(podePublicarStory("listener", "u", [], ["ouvinte"]).pode, false);
  });
});

describe("novaConquista (celebração uma vez só)", () => {
  it("1ª leitura no aparelho só registra", () => {
    assert.equal(novaConquista(null, ["ouvinte", "artista"]), null);
  });
  it("papel novo celebra; já visto não repete; ouvinte não celebra", () => {
    assert.equal(novaConquista(["ouvinte"], ["ouvinte", "playlister"]), "playlister");
    assert.equal(novaConquista(["ouvinte", "playlister"], ["ouvinte", "playlister"]), null);
    assert.equal(novaConquista(["ouvinte", "playlister"], ["ouvinte", "artista", "playlister"]), "artista");
    assert.equal(novaConquista([], ["ouvinte"]), null);
  });
  it("as duas de uma vez: celebra o papel mais alto", () => {
    assert.equal(novaConquista(["ouvinte"], ["ouvinte", "artista", "playlister"]), "artista");
  });
});

describe("nomeArtisticoValido", () => {
  it("apara espaços e respeita 1 a 80", () => {
    assert.equal(nomeArtisticoValido("  Lia   Norte "), "Lia Norte");
    assert.equal(nomeArtisticoValido("   "), null);
    assert.equal(nomeArtisticoValido("x".repeat(81)), null);
    assert.equal(nomeArtisticoValido(42), null);
  });
});
