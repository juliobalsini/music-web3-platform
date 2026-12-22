import assert from "node:assert/strict";
import { test } from "node:test";

import { sugerirCidades } from "../lib/perfil/cidades.ts";

test("exige 3 letras", () => assert.deepEqual(sugerirCidades("re"), []));
test("ignora acento e caixa", () => assert.ok(sugerirCidades("sao").includes("São Paulo, Brasil")));
test("acha por prefixo", () => assert.deepEqual(sugerirCidades("reci"), ["Recife, Brasil"]));
test("limita o número", () => assert.ok(sugerirCidades("sao", 1).length <= 1));
