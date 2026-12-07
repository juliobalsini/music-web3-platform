import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

// #326: playlist_saves (playlist_id, user_id → profiles) criou um 2º caminho playlists↔profiles e o embed
// "profiles(display_name)" sem dica passou a falhar com PGRST201 (toda playlist virava 404/erro).
// Regra: todo embed de profiles leva dica (!coluna ou !nome_da_fk).
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (n === "node_modules" || n.startsWith(".")) return [];
    return statSync(p).isDirectory() ? arquivos(p) : /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}

describe("embed de profiles com dica (#326)", () => {
  it("nenhum select embute profiles( sem !dica", () => {
    const achados = ["lib", "app", "components"].flatMap(arquivos).flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .map((l, i) => ({ l, i }))
        .filter(({ l }) => /[",\s]profiles\(/.test(l) && !/from\("profiles"\)/.test(l) && /select\(|^\s*"/.test(l))
        .map(({ i }) => `${f}:${i + 1}`),
    );
    assert.deepEqual(achados, []);
  });
  it("a leitura da playlist usa a FK do curador", () => {
    const src = readFileSync("lib/playlists/queries.ts", "utf8");
    assert.match(src, /profiles!curator_id\(display_name\)/);
  });
});
