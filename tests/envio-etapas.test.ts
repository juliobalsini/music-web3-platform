import assert from "node:assert/strict";
import { test } from "node:test";

import { faltaNoAudio, lerRascunho, picosDaOnda, RASCUNHO_VAZIO, rascunhoVazio, tituloDoArquivo } from "../lib/storage/envio-etapas.ts";

test("título sugerido pelo nome do arquivo", () => {
  assert.equal(tituloDoArquivo("noite-em-santa-teresa_master-final.wav"), "Noite em santa teresa");
  assert.equal(tituloDoArquivo("03 - Ladeira v2.mp3"), "Ladeira v2");
  assert.equal(tituloDoArquivo("02-bonde-das-onze.wav"), "Bonde das onze");
  assert.equal(tituloDoArquivo("Garoa Fina.flac"), "Garoa Fina");
  assert.equal(tituloDoArquivo("final.mp3"), "Final");
});

test("picos da onda: normaliza pelo maior e mantém mínimo visível", () => {
  const a = new Float32Array(1000);
  for (let i = 500; i < 600; i++) a[i] = i === 550 ? -0.5 : 0.25;
  const p = picosDaOnda(a, 10);
  assert.equal(p.length, 10);
  assert.equal(p[5], 1);
  assert.equal(p[0], 0.08);
  assert.deepEqual(picosDaOnda([], 4), [0.08, 0.08, 0.08, 0.08]);
});

test("rascunho: lê só campos válidos", () => {
  assert.equal(lerRascunho(null), null);
  assert.equal(lerRascunho("{quebrado"), null);
  const r = lerRascunho(JSON.stringify({ modo: "album", tituloAlbum: "EP", tipoAlbum: "x", genero: 3, ficha: { composer: "Lia", extra: 1 } }));
  assert.deepEqual(r, { ...RASCUNHO_VAZIO, modo: "album", tituloAlbum: "EP", ficha: { ...RASCUNHO_VAZIO.ficha, composer: "Lia" } });
  assert.equal(rascunhoVazio(RASCUNHO_VAZIO), true);
  assert.equal(rascunhoVazio({ ...RASCUNHO_VAZIO, clima: "chuva" }), false);
});

test("etapa Áudio: diz o que falta", () => {
  const base = { temArquivo: true, titulo: "A", tituloAlbum: "EP", faixas: [{ titulo: "1" }, { titulo: "2" }] };
  assert.equal(faltaNoAudio("single", base), null);
  assert.equal(faltaNoAudio("single", { ...base, temArquivo: false }), "Escolha o arquivo de áudio.");
  assert.equal(faltaNoAudio("single", { ...base, titulo: " " }), "Dê um título à faixa.");
  assert.equal(faltaNoAudio("album", base), null);
  assert.equal(faltaNoAudio("album", { ...base, faixas: [{ titulo: "1" }] }), "Adicione pelo menos 2 faixas.");
  assert.equal(faltaNoAudio("album", { ...base, faixas: [{ titulo: "1" }, { titulo: "" }] }), "Dê um título a cada faixa.");
});
