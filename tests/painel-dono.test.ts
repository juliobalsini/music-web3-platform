import assert from "node:assert/strict";
import test from "node:test";

import { abasDoDono, faixasDaSemana, numeroCurto, playlistEmAlta, porcentagens, semanaDoOuvinte, textoHoras } from "../lib/perfil/painel.ts";

const AGORA = Date.parse("2026-12-17T12:00:00Z");
const h = (dias: number) => new Date(AGORA - dias * 86_400_000).toISOString();

test("abasDoDono: Ouvinte é a base; Artista e Playlister só conquistados", () => {
  assert.deepEqual(abasDoDono({ artista: false, playlister: false }), ["ouvinte"]);
  assert.deepEqual(abasDoDono({ artista: true, playlister: false }), ["ouvinte", "artista"]);
  assert.deepEqual(abasDoDono({ artista: true, playlister: true }), ["ouvinte", "artista", "playlister"]);
});

test("semanaDoOuvinte: minutos, variação e faixas diferentes", () => {
  const e = [
    { track_id: "a", seconds_listened: 600, is_valid: true, started_at: h(1) },
    { track_id: "b", seconds_listened: 600, is_valid: false, started_at: h(2) },
    { track_id: "a", seconds_listened: 600, is_valid: true, started_at: h(10) },
  ];
  assert.deepEqual(semanaDoOuvinte(e, AGORA), { minutos: 20, variacao: 100, faixas: 2 });
  assert.deepEqual(semanaDoOuvinte([], AGORA), { minutos: 0, variacao: null, faixas: 0 });
});

test("textoHoras e numeroCurto", () => {
  assert.equal(textoHoras(45), "45 min");
  assert.equal(textoHoras(60), "1h");
  assert.equal(textoHoras(760), "12h40");
  assert.equal(numeroCurto(1904), "1.904");
  assert.equal(numeroCurto(12_400), "12,4 mil");
});

test("faixasDaSemana: só válidas, da semana e do catálogo", () => {
  const e = [
    { track_id: "a", seconds_listened: 60, is_valid: true, started_at: h(1) },
    { track_id: "a", seconds_listened: 60, is_valid: true, started_at: h(2) },
    { track_id: "b", seconds_listened: 60, is_valid: true, started_at: h(3) },
    { track_id: "c", seconds_listened: 60, is_valid: true, started_at: h(1) },
    { track_id: "b", seconds_listened: 60, is_valid: true, started_at: h(9) },
  ];
  assert.deepEqual(faixasDaSemana(e, new Set(["a", "b"]), AGORA), [{ id: "a", vezes: 2 }, { id: "b", vezes: 1 }]);
});

test("porcentagens somam 100; sem total, nada", () => {
  const r = porcentagens([{ valor: 1 }, { valor: 1 }, { valor: 1 }]);
  assert.equal(r.reduce((n, x) => n + x.pct, 0), 100);
  assert.deepEqual(porcentagens([{ valor: 0 }]), []);
});

test("playlistEmAlta: a de mais escutas; sem escutas, nenhuma", () => {
  assert.equal(playlistEmAlta([{ id: "x", escutas: 3 }, { id: "y", escutas: 9 }])?.id, "y");
  assert.equal(playlistEmAlta([{ id: "x", escutas: 0 }]), null);
});
