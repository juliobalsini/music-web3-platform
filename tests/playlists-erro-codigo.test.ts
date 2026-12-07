import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { codigoDoErro } from "../lib/playlists/rules.ts";

describe("codigoDoErro (#326)", () => {
  it("devolve o código do PostgREST", () => {
    assert.equal(codigoDoErro({ code: "PGRST201", message: "dados pessoais" }), "PGRST201");
  });
  it("sem código vira sem-codigo, sem vazar a mensagem", () => {
    assert.equal(codigoDoErro({ message: "x@y.com" }), "sem-codigo");
    assert.equal(codigoDoErro(null), "sem-codigo");
  });
  it("limita o tamanho", () => {
    assert.equal(codigoDoErro({ code: "a".repeat(40) }).length, 16);
  });
});
