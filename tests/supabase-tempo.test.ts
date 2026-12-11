import assert from "node:assert/strict";
import test from "node:test";

import { fetchMedido, linhaTempo, rotuloConsulta, serverTiming } from "../lib/supabase/tempo.ts";

const BASE = "https://abc.supabase.co";

test("rótulo da consulta sem query string nem ids", () => {
  assert.equal(rotuloConsulta(`${BASE}/rest/v1/tracks?select=id&artist_id=eq.123`), "rest:tracks");
  assert.equal(rotuloConsulta(`${BASE}/rest/v1/rpc/ouvintes_do_mes`), "rpc:ouvintes_do_mes");
  assert.equal(rotuloConsulta(`${BASE}/auth/v1/user`), "auth:user");
  assert.equal(rotuloConsulta(`${BASE}/auth/v1/token?grant_type=refresh_token`), "auth:token");
  assert.equal(rotuloConsulta(`${BASE}/storage/v1/object/avatars/u1/foto.jpg`), "storage");
  assert.equal(rotuloConsulta(`${BASE}/rest/v1/fulano%40mail.com`), "rest:?");
  assert.equal(rotuloConsulta("não é url"), "outro");
});

test("linha do log arredonda e não leva dado pessoal", () => {
  assert.equal(linhaTempo("rest:tracks", "get", 200, 123.6), "[tempo] consulta rest:tracks GET 200 124ms");
  assert.equal(linhaTempo("auth:user", "GET", "erro", 5), "[tempo] consulta auth:user GET erro 5ms");
});

test("fetchMedido registra cada ida e repassa a resposta", async () => {
  const linhas: string[] = [];
  let t = 0;
  const base = (async () => ((t = 42), new Response("ok", { status: 206 }))) as typeof fetch;
  const f = fetchMedido((l) => linhas.push(l), base, () => t);
  const r = await f(`${BASE}/rest/v1/playlists?id=eq.9`, { method: "HEAD" });
  assert.equal(r.status, 206);
  assert.deepEqual(linhas, ["[tempo] consulta rest:playlists HEAD 206 42ms"]);
});

test("fetchMedido registra a falha de rede e repassa o erro", async () => {
  const linhas: string[] = [];
  const base = (async () => {
    throw new TypeError("rede");
  }) as typeof fetch;
  const f = fetchMedido((l) => linhas.push(l), base, () => 0);
  await assert.rejects(f(new URL(`${BASE}/auth/v1/user`)), TypeError);
  assert.deepEqual(linhas, ["[tempo] consulta auth:user GET erro 0ms"]);
});

test("cabeçalho Server-Timing válido", () => {
  assert.equal(serverTiming([{ nome: "auth", ms: 12.345, desc: "sessao" }]), 'auth;dur=12.3;desc="sessao"');
  assert.equal(serverTiming([{ nome: "auth", ms: -1 }, { nome: "db", ms: 3 }]), "auth;dur=0.0, db;dur=3.0");
  assert.equal(serverTiming([{ nome: "a b", ms: 1 }, { nome: "x", ms: NaN }, { nome: "y", ms: 1, desc: 'q"' }]), "y;dur=1.0");
});
