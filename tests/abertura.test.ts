import assert from "node:assert/strict";
import { test } from "node:test";

import { CHAVE_ABERTURA, SCRIPT_ABERTURA } from "../lib/abertura.ts";

/** Roda o script do <head> com um sessionStorage falso e devolve a marca de <html> e o que ficou gravado. */
function rodar(sessao: Map<string, string> | null) {
  const attrs = new Map<string, string>();
  const documento = { documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v) } };
  const storage = sessao
    ? { getItem: (k: string) => sessao.get(k) ?? null, setItem: (k: string, v: string) => void sessao.set(k, v) }
    : {
        getItem: () => {
          throw new Error("bloqueado");
        },
        setItem: () => {
          throw new Error("bloqueado");
        },
      };
  new Function("document", "sessionStorage", SCRIPT_ABERTURA)(documento, storage);
  return attrs.get("data-abertura") ?? null;
}

test("1ª visita da sessão: abertura aparece e a sessão fica marcada", () => {
  const sessao = new Map<string, string>();
  assert.equal(rodar(sessao), null);
  assert.equal(sessao.get(CHAVE_ABERTURA), "1");
});

test("sessão que já viu: <html> marcado como vista (CSS esconde)", () => {
  assert.equal(rodar(new Map([[CHAVE_ABERTURA, "1"]])), "vista");
});

test("sem sessionStorage: não mostra a abertura", () => {
  assert.equal(rodar(null), "vista");
});
