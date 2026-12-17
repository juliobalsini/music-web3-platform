import assert from "node:assert/strict";
import test from "node:test";

import { faixasQueSeguram, fatiasDeOrigem, normalizarOrigem, origemDaTela, ouvintesPorOrigem } from "../lib/listen/origem.ts";

const ID = "11111111-2222-4333-8444-555555555555";

test("normalizarOrigem: lista fechada e ref só uuid nas origens com alvo", () => {
  assert.deepEqual(normalizarOrigem("playlist", ID), { origem: "playlist", ref: ID });
  assert.deepEqual(normalizarOrigem("radio", ID), { origem: "radio", ref: null });
  assert.deepEqual(normalizarOrigem("hack'; drop", "x"), { origem: "outro", ref: null });
  assert.deepEqual(normalizarOrigem("perfil", "nao-uuid"), { origem: "perfil", ref: null });
});

test("origemDaTela: rádio, playlist, perfil, story, busca, link e outro", () => {
  assert.deepEqual(origemDaTela("/", "", false), { origem: "radio", ref: null });
  assert.deepEqual(origemDaTela("/", "?tocar=abc", false), { origem: "link_compartilhado", ref: null });
  assert.deepEqual(origemDaTela(`/playlist/${ID}`, "", false), { origem: "playlist", ref: ID });
  assert.deepEqual(origemDaTela(`/playlist/${ID}`, "", true), { origem: "link_compartilhado", ref: null });
  assert.deepEqual(origemDaTela(`/perfil/${ID}`, "", false), { origem: "perfil", ref: ID });
  assert.deepEqual(origemDaTela("/stories", "", false), { origem: "story", ref: null });
  assert.deepEqual(origemDaTela("/explorar", "?q=samba", false), { origem: "busca", ref: null });
  assert.deepEqual(origemDaTela("/explorar", "", false), { origem: "outro", ref: null });
  assert.deepEqual(origemDaTela("/biblioteca", "", false), { origem: "outro", ref: null });
});

test("fatiasDeOrigem: 3 maiores + Outros; sem origem, nada", () => {
  assert.deepEqual(fatiasDeOrigem([{ origem: null, valor: 10 }]), []);
  const f = fatiasDeOrigem([
    { origem: "radio", valor: 50 },
    { origem: "playlist", valor: 30 },
    { origem: "busca", valor: 10 },
    { origem: "story", valor: 5 },
    { origem: "outro", valor: 5 },
    { origem: null, valor: 99 },
  ]);
  assert.deepEqual(f, [
    { rotulo: "Rádio", valor: 50 },
    { rotulo: "Playlists", valor: 30 },
    { rotulo: "Busca", valor: 10 },
    { rotulo: "Outros", valor: 10 },
  ]);
});

test("ouvintesPorOrigem: cada pessoa conta uma vez, pela primeira origem", () => {
  const r = ouvintesPorOrigem([
    { user_id: "a", origem: "playlist", started_at: "2026-12-10T10:00:00Z" },
    { user_id: "a", origem: "radio", started_at: "2026-12-09T10:00:00Z" },
    { user_id: "b", origem: "radio", started_at: "2026-12-10T10:00:00Z" },
    { user_id: "c", origem: null, started_at: "2026-12-10T10:00:00Z" },
  ]);
  assert.deepEqual(r, [{ origem: "radio", valor: 2 }]);
});

test("faixasQueSeguram: média da fração ouvida (até 1), mínimo de escutas", () => {
  const dur = new Map([["a", 100], ["b", 200]]);
  const r = faixasQueSeguram(
    [
      { track_id: "a", seconds_listened: 100 },
      { track_id: "a", seconds_listened: 150 },
      { track_id: "a", seconds_listened: 40 },
      { track_id: "b", seconds_listened: 200 },
      { track_id: "x", seconds_listened: 10 },
    ],
    dur,
  );
  assert.deepEqual(r, [{ id: "a", pct: 80 }]);
});
