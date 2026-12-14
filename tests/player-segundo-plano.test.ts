import assert from "node:assert/strict";
import test from "node:test";

import { proximaParaPreparar } from "../lib/player/preparar.ts";
import { createUrlCache } from "../lib/player/url-cache.ts";
import { lerPausa } from "../lib/rum/rules.ts";

// #385: com a tela apagada, a troca de faixa no fim da anterior não pode esperar rede.
test("URL preparada sai do cache sem rede (troca síncrona no onEnded)", async () => {
  let idas = 0;
  let agora = 0;
  const cache = createUrlCache(
    async (id) => {
      idas += 1;
      return { url: `https://audio/${id}`, expiresAt: agora + 60 * 60 * 1000 };
    },
    () => agora,
  );
  assert.equal(cache.peek("b"), null, "sem preparo: precisa de rede");
  await cache.get("b"); // preparo antes do fim da faixa atual
  assert.equal(idas, 1);
  // A troca usa peek(): devolve a URL na mesma volta do laço, sem Promise nem nova ida ao servidor.
  const url = cache.peek("b");
  assert.equal(typeof url, "string");
  assert.equal(url, "https://audio/b");
  assert.equal(idas, 1);
  agora += 56 * 60 * 1000; // perto de expirar: volta a exigir rede
  assert.equal(cache.peek("b"), null);
});

test("aba oculta prepara a próxima já, sem esperar 70%", () => {
  const fila = [{ id: "a" }, { id: "b" }];
  assert.equal(proximaParaPreparar(fila, "a", 5, 100, false), null);
  assert.deepEqual(proximaParaPreparar(fila, "a", 5, 100, false, true), { id: "b" });
  assert.deepEqual(proximaParaPreparar(fila, "a", 0, Number.NaN, false, true), { id: "b" });
  assert.equal(proximaParaPreparar([{ id: "a" }], "a", 5, 100, true, true), null);
});

test("beacon de pausa: só motivo, estado do som e visibilidade conhecidos", () => {
  assert.deepEqual(lerPausa({ tipo: "pausa", motivo: "meio", ctx: "suspended", vis: "hidden" }), {
    motivo: "meio",
    ctx: "suspended",
    vis: "hidden",
  });
  assert.equal(lerPausa({ tipo: "pausa", motivo: "outro", ctx: "running", vis: "hidden" }), null);
  assert.equal(lerPausa({ tipo: "pausa", motivo: "meio", ctx: "x", vis: "hidden" }), null);
  assert.equal(lerPausa({ motivo: "meio", ctx: "running", vis: "hidden" }), null);
  assert.equal(lerPausa({ rota: "/", ttfb: 10 }), null);
});
