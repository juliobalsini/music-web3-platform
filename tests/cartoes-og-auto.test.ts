import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { chaveOg, chaveOgAuto, chaveOgAutoDe, escolherChaveOg } from "../lib/compartilhar/og.ts";

// #385, item 2b: cartão gerado no Actions em audio/stream/og/ (coluna og_auto).
const ID = "cef19e13-7588-4ea5-89ab-ccbf20407098";
const DONO = "efaf8fee-0000-4000-8000-000000000001";
const IMP = "0123456789abcdef";

test("chave automática: formato aceito pelo check da migration e preso ao item", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261215000000_og_auto.sql", import.meta.url), "utf8");
  const res = [...sql.matchAll(/og_auto ~ '([^']+)'/g)].map((m) => new RegExp(m[1]));
  assert.equal(res.length, 4);
  const alvos = ["faixa", "playlist", "album", "perfil"] as const;
  alvos.forEach((alvo, i) => {
    const k = chaveOgAuto(alvo, ID, IMP);
    assert.ok(res[i].test(k), `${alvo} passa no check`);
    assert.ok(chaveOgAutoDe(k, alvo, ID));
    assert.equal(chaveOgAutoDe(k, alvo, DONO), false);
  });
  assert.ok(chaveOgAuto("faixa", ID, IMP).startsWith("audio/stream/"), "prefixo que a chave do Actions escreve");
});

test("og:image: a do dono vale mais; senão a automática; senão nenhuma", () => {
  const dono = chaveOg(DONO, "playlist", ID, IMP);
  const auto = chaveOgAuto("playlist", ID, IMP);
  assert.equal(escolherChaveOg({ og_path: dono, og_auto: auto, dono: DONO }, "playlist", ID), dono);
  assert.equal(escolherChaveOg({ og_path: null, og_auto: auto, dono: DONO }, "playlist", ID), auto);
  assert.equal(escolherChaveOg({ og_path: null, og_auto: chaveOgAuto("faixa", ID, IMP), dono: DONO }, "playlist", ID), null);
  assert.equal(escolherChaveOg({ og_path: null, og_auto: "audio/stream/x.jpg", dono: DONO }, "playlist", ID), null);
  assert.equal(escolherChaveOg({ dono: DONO }, "playlist", ID), null);
});
