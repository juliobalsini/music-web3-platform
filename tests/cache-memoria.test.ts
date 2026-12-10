import assert from "node:assert/strict";
import test from "node:test";

import { memoEmMemoria } from "../lib/cache/memoria.ts";

test("guarda o resultado até vencer e lê de novo depois", async () => {
  let t = 0;
  let chamadas = 0;
  const m = memoEmMemoria(async () => (chamadas++, t), { ttlMs: 60_000, agora: () => t });
  assert.equal(await m(), 0);
  t = 59_999;
  assert.equal(await m(), 0);
  assert.equal(chamadas, 1);
  t = 60_000;
  assert.equal(await m(), 60_000);
  assert.equal(chamadas, 2);
});

test("requisições simultâneas compartilham a mesma leitura", async () => {
  let chamadas = 0;
  const m = memoEmMemoria(async () => ++chamadas, { ttlMs: 1000 });
  assert.deepEqual(await Promise.all([m(), m(), m()]), [1, 1, 1]);
});

test("invalidar força nova leitura", async () => {
  let chamadas = 0;
  const m = memoEmMemoria(async () => ++chamadas, { ttlMs: 1000 });
  await m();
  m.invalidar();
  assert.equal(await m(), 2);
});

test("erro não fica guardado", async () => {
  let falhar = true;
  const m = memoEmMemoria(
    async () => {
      if (falhar) throw new Error("x");
      return 2;
    },
    { ttlMs: 1000 },
  );
  await assert.rejects(m(), /x/);
  falhar = false;
  assert.equal(await m(), 2);
});

test("separa por chave e respeita o máximo de entradas", async () => {
  let chamadas = 0;
  const m = memoEmMemoria(async (id: string) => (chamadas++, id), { ttlMs: 1000, chave: (id: string) => id, maxEntradas: 2 });
  await m("a");
  await m("b");
  await m("c"); // "a" sai
  await m("b");
  assert.equal(chamadas, 3);
  await m("a");
  assert.equal(chamadas, 4);
});
