import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

// Versões do Next que quebraram o Worker (OpenNext/Cloudflare) em produção. Dependabot pode repropor:
// este teste reprova o PR no gate. Remover a versão daqui só depois de validar o deploy (ver DECISIONS 145).
const QUEBRADAS = ["16.5.0"];

describe("versão do Next compatível com o Worker", () => {
  it("next e eslint-config-next fora das versões quebradas", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    for (const nome of ["next", "eslint-config-next"]) {
      const v = (pkg.dependencies?.[nome] ?? pkg.devDependencies?.[nome] ?? "").replace(/^[\^~]/, "");
      assert.ok(!QUEBRADAS.includes(v), `${nome}@${v} derrubou o Worker em produção (#316); manter a versão anterior`);
    }
  });
});
