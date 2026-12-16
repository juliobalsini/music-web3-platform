import assert from "node:assert/strict";
import { test } from "node:test";

import { destinoLinkRadio, ehRoboDePrevia, lerFaixaCompartilhada } from "../lib/compartilhar/link-radio.ts";

const ID = "3f2b1c4d-5e6f-4a1b-8c9d-0e1f2a3b4c5d";
const CHROME = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

test("pessoa com ?de=radio vai direto para a Rádio com a faixa", () => {
  assert.equal(destinoLinkRadio(`/faixa/${ID}`, new URLSearchParams("de=radio"), CHROME), `/?tocar=${ID}`);
  assert.equal(destinoLinkRadio(`/faixa/${ID.toUpperCase()}/`, new URLSearchParams("de=radio"), IPHONE), `/?tocar=${ID}`);
});

test("robôs de prévia recebem a página com a meta OG", () => {
  for (const ua of [
    "WhatsApp/2.23.20.0 A",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "Twitterbot/1.0",
    "TelegramBot (like TwitterBot)",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "",
  ]) {
    assert.equal(ehRoboDePrevia(ua), true, ua);
    assert.equal(destinoLinkRadio(`/faixa/${ID}`, new URLSearchParams("de=radio"), ua), null, ua);
  }
  assert.equal(ehRoboDePrevia(CHROME), false);
  assert.equal(ehRoboDePrevia(IPHONE), false);
  // Marca de celular com "bot" no nome não é robô.
  assert.equal(ehRoboDePrevia("Mozilla/5.0 (Linux; Android 13; CUBOT X30) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36"), false);
});

test("sem ?de=radio, outro caminho ou id inválido: segue para a página", () => {
  assert.equal(destinoLinkRadio(`/faixa/${ID}`, new URLSearchParams(""), CHROME), null);
  assert.equal(destinoLinkRadio(`/playlist/${ID}`, new URLSearchParams("de=radio"), CHROME), null);
  assert.equal(destinoLinkRadio("/faixa/nao-e-uuid", new URLSearchParams("de=radio"), CHROME), null);
});

test("lerFaixaCompartilhada aceita só uuid", () => {
  assert.equal(lerFaixaCompartilhada(ID), ID);
  assert.equal(lerFaixaCompartilhada([ID.toUpperCase()]), ID);
  assert.equal(lerFaixaCompartilhada("x"), null);
  assert.equal(lerFaixaCompartilhada(undefined), null);
});
