import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";

import { DIAS_DESFAZER, SEGUNDOS_DESFAZER, diasRestantes, inicioJanela, isTipoEnvio, parseTituloEnvio, podeDesfazer, TABELA } from "../lib/envios/rules.ts";

const DIA = 24 * 60 * 60 * 1000;
const agora = Date.parse("2026-11-15T12:00:00Z");

describe("exclusão lógica (Meus envios)", () => {
  it("desfaz só dentro de 30 dias", () => {
    assert.equal(DIAS_DESFAZER, 30);
    assert.equal(podeDesfazer(new Date(agora - DIA).toISOString(), agora), true);
    assert.equal(podeDesfazer(new Date(agora - 30 * DIA + 1000).toISOString(), agora), true);
    assert.equal(podeDesfazer(new Date(agora - 30 * DIA).toISOString(), agora), false);
    assert.equal(podeDesfazer(null, agora), false);
    assert.equal(podeDesfazer("ontem", agora), false);
  });

  it("conta os dias que restam (arredonda para cima, nunca negativo)", () => {
    assert.equal(diasRestantes(new Date(agora).toISOString(), agora), 30);
    assert.equal(diasRestantes(new Date(agora - 29.5 * DIA).toISOString(), agora), 1);
    assert.equal(diasRestantes(new Date(agora - 40 * DIA).toISOString(), agora), 0);
    assert.equal(diasRestantes("x", agora), 0);
  });

  it("janela da lista de apagados começa 30 dias atrás", () => {
    assert.equal(inicioJanela(agora), new Date(agora - 30 * DIA).toISOString());
  });

  it("aceita só os quatro tipos e sempre filtra pela coluna do dono", () => {
    for (const t of ["faixa", "album", "playlist", "story"]) assert.equal(isTipoEnvio(t), true);
    for (const t of ["profiles", "", null, 1, "points_ledger"]) assert.equal(isTipoEnvio(t), false);
    assert.deepEqual(Object.values(TABELA).map((x) => `${x.tabela}.${x.dono}`), ["tracks.artist_id", "albums.artist_id", "playlists.curator_id", "stories.author_id"]);
  });

  it("título editado: trim, espaços colapsados, limite do banco", () => {
    assert.equal(parseTituloEnvio("  Nova   faixa \n", 200), "Nova faixa");
    assert.equal(parseTituloEnvio("   ", 200), null);
    assert.equal(parseTituloEnvio("a".repeat(121), 120), null);
    assert.equal(parseTituloEnvio(42, 120), null);
  });
});

describe("apagado some de todas as listas (#300)", () => {
  const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  it("Desfazer fica 8 s na tela", () => {
    assert.equal(SEGUNDOS_DESFAZER, 8);
    assert.match(ler("components/envios.tsx"), /SEGUNDOS_DESFAZER \* 1000/);
  });
  it("Meus envios não tem lista de apagados", () => {
    const s = ler("app/meus-envios/page.tsx");
    assert.doesNotMatch(s, /listarApagados|aria-label="Apagados"/);
  });
  it("confirmação diz que não pode ser desfeito", () => {
    for (const f of ["components/envios.tsx", "components/story-paineis.tsx", "components/acoes-playlist.tsx"]) assert.match(ler(f), /Isso não pode ser desfeito\./);
  });
  it("apagar story e playlist invalida o catálogo", () => {
    assert.match(ler("app/api/stories/[id]/route.ts"), /catalogoMudou\(\)/);
    assert.match(ler("app/playlist/actions.ts"), /apagarPlaylist[\s\S]*catalogoMudou\(\)/);
  });
  it("leituras com service_role de faixas repetem o filtro de apagadas", () => {
    assert.match(ler("lib/radio/queries.ts"), /q\.is\("deleted_at", null\)/);
    assert.match(ler("app/api/tracks/[id]/play/route.ts"), /\.is\("deleted_at", null\)/);
  });
});
