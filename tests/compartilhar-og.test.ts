import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { cartaoDaFaixa, cartaoDaPlaylist } from "../lib/compartilhar/cartao.ts";
import { metaCompartilhavel } from "../lib/compartilhar/meta.ts";
import { chaveOg, chaveOgDe, ehChaveOg, impressaoOg, TABELA_OG } from "../lib/compartilhar/og.ts";

const U = "11111111-2222-4333-8444-555555555555";
const ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("cartão player por conteúdo (#341, fatia 2)", () => {
  it("impressão muda com título, contagem e capa, e ignora URLs assinadas", () => {
    const base = { tipo: "playlist" as const, titulo: "Noite", curador: "Ana", faixas: 5 };
    const a = impressaoOg({ ...base, capas: ["https://x/a?sig=1"] }, ["covers/u/1"]);
    assert.match(a, /^[0-9a-f]{16}$/);
    assert.equal(a, impressaoOg({ ...base, capas: ["https://x/a?sig=2"] }, ["covers/u/1"]));
    assert.notEqual(a, impressaoOg({ ...base, titulo: "Dia" }, ["covers/u/1"]));
    assert.notEqual(a, impressaoOg({ ...base, faixas: 6 }, ["covers/u/1"]));
    assert.notEqual(a, impressaoOg(base, ["covers/u/2"]));
  });

  it("chave fica em covers/<dono>/ (servida pelo proxy) e só vale para o dono e o item", () => {
    const k = chaveOg(U, "playlist", ID, "0123456789abcdef");
    assert.equal(k, `covers/${U}/og-playlist-${ID}-0123456789abcdef.jpg`);
    assert.ok(ehChaveOg(k));
    assert.ok(chaveOgDe(k, U, "playlist", ID));
    assert.ok(!chaveOgDe(k, ID, "playlist", ID));
    assert.ok(!chaveOgDe(k, U, "faixa", ID));
    assert.ok(!ehChaveOg(`covers/${U}/og-playlist-${ID}-0123456789abcdef.png`));
    assert.ok(!ehChaveOg(`audio/stream/${U}/og-playlist-${ID}-0123456789abcdef.jpg`));
    assert.ok(!ehChaveOg(`covers/${U}/../og-playlist-${ID}-0123456789abcdef.jpg`));
    assert.ok(!ehChaveOg(null));
  });

  it("o check da migration aceita a mesma chave", () => {
    const sql = readFileSync(new URL("../supabase/migrations/20261209000000_og_path.sql", import.meta.url), "utf8");
    const re = /og_path ~ '([^']+)'/.exec(sql)?.[1];
    assert.ok(re);
    assert.ok(new RegExp(re).test(chaveOg(U, "faixa", ID, "0123456789abcdef")));
  });

  it("álbum e perfil (fatia 3): chave própria por alvo e check da migration nova", () => {
    const sql = readFileSync(new URL("../supabase/migrations/20261212000000_og_path_album_perfil.sql", import.meta.url), "utf8");
    const [album, perfil] = [...sql.matchAll(/og_path ~ '([^']+)'/g)].map((m) => new RegExp(m[1]));
    const ka = chaveOg(U, "album", ID, "0123456789abcdef");
    const kp = chaveOg(U, "perfil", U, "0123456789abcdef");
    assert.ok(ehChaveOg(ka) && ehChaveOg(kp));
    assert.ok(chaveOgDe(kp, U, "perfil", U));
    assert.ok(!chaveOgDe(kp, U, "perfil", ID));
    assert.ok(!chaveOgDe(ka, U, "faixa", ID));
    assert.ok(album.test(ka) && !album.test(kp));
    assert.ok(perfil.test(kp) && !perfil.test(ka));
    assert.deepEqual(TABELA_OG.perfil, { tabela: "profiles", dono: "id" });
    assert.deepEqual(TABELA_OG.album, { tabela: "albums", dono: "artist_id" });
  });

  it("dados do cartão no navegador: capa pela rota do app; playlist usa capa própria ou mosaico de até 4", () => {
    const f = (id: string, hasCover: boolean) => ({ id, title: `T${id}`, artistName: "Ana", hasCover });
    assert.deepEqual(cartaoDaFaixa(f("1", true)), { tipo: "faixa", titulo: "T1", artista: "Ana", capa: "/api/tracks/1/capa" });
    assert.equal((cartaoDaFaixa(f("1", false)) as { capa?: string }).capa, undefined);
    const fs = ["1", "2", "3", "4", "5", "6"].map((i) => f(i, i !== "2"));
    const p = cartaoDaPlaylist({ titulo: "Noite", curador: null, faixas: fs }) as { capas: string[]; faixas: number; curador: string };
    assert.deepEqual(p.capas, ["/api/tracks/1/capa", "/api/tracks/3/capa", "/api/tracks/4/capa", "/api/tracks/5/capa"]);
    assert.equal(p.faixas, 6);
    assert.equal(p.curador, "radioOn");
    assert.deepEqual((cartaoDaPlaylist({ titulo: "N", curador: "A", faixas: fs, capa: "/api/playlists/x/capa?v=1" }) as { capas: string[] }).capas, ["/api/playlists/x/capa?v=1"]);
  });

  it("meta usa o cartão do conteúdo quando existe; senão a imagem da marca", () => {
    const url = `https://radioon-audio.radioon.workers.dev/a/covers/${U}/og-faixa-${ID}-0123456789abcdef.jpg`;
    const m = metaCompartilhavel({ titulo: "Mar · Ana", caminho: "/faixa/x", imagem: url });
    const img = (m.openGraph?.images as { url: string; width: number; height: number }[])[0];
    assert.equal(img.url, url);
    assert.equal(img.width, 1200);
    assert.equal(img.height, 630);
    assert.deepEqual((m.twitter as { images: string[] }).images, [url]);
    const semImagem = metaCompartilhavel({ titulo: "Mar", caminho: "/faixa/x" });
    assert.equal((semImagem.openGraph?.images as { url: string }[])[0].url, "/og.jpg");
  });
});
