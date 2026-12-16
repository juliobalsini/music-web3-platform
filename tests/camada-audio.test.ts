import assert from "node:assert/strict";
import { test } from "node:test";

import { criarCamada } from "../lib/player/camada-audio.ts";

/** <audio> de mentira: play()/pause() disparam os eventos como no navegador. */
class Falso extends EventTarget {
  paused = true;
  play() {
    this.paused = false;
    this.dispatchEvent(new Event("play"));
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  }
}

function montar(criarCanal: () => null | ReturnType<typeof canalPar> = () => null) {
  const camada = criarCamada(criarCanal as never);
  const el = new Falso();
  let retomadas = 0;
  camada.registrarPrincipal({ el, pausar: () => el.pause(), retomar: () => (retomadas++, el.play()) });
  el.addEventListener("play", () => camada.principalTocou());
  return { camada, el, retomadas: () => retomadas };
}

test("prévia pausa a principal e a devolve ao ser liberada", () => {
  const { camada, el, retomadas } = montar();
  el.play();
  const previa = new Falso();
  const liberar = camada.registrarPrevia(previa);
  previa.play();
  assert.equal(el.paused, true);
  assert.equal(previa.paused, false);
  // Pausar a prévia (segurar o story) não devolve a principal; só liberar.
  previa.pause();
  assert.equal(el.paused, true);
  liberar();
  assert.equal(el.paused, false);
  assert.equal(retomadas(), 1);
});

test("principal parada continua parada depois da prévia", () => {
  const { camada, el, retomadas } = montar();
  const previa = new Falso();
  const liberar = camada.registrarPrevia(previa);
  previa.play();
  liberar();
  assert.equal(el.paused, true);
  assert.equal(retomadas(), 0);
});

test("nunca dois áudios: tocar a principal pausa a prévia (e não devolve depois)", () => {
  const { camada, el, retomadas } = montar();
  el.play();
  const previa = new Falso();
  const liberar = camada.registrarPrevia(previa);
  previa.play();
  el.play();
  assert.equal(previa.paused, true);
  liberar();
  assert.equal(retomadas(), 0);
  // Duas prévias: a nova pausa a anterior.
  const a = new Falso();
  const b = new Falso();
  camada.registrarPrevia(a);
  camada.registrarPrevia(b);
  a.play();
  b.play();
  assert.equal(a.paused, true);
  assert.equal(b.paused, false);
});

test("prévia liberada não toca solta (URL que chegou depois de fechar)", () => {
  const { camada } = montar();
  const previa = new Falso();
  camada.registrarPrevia(previa)();
  previa.play();
  assert.equal(previa.paused, true);
});

/** Par de canais ligados (duas abas). */
function canalPar() {
  type C = { postMessage(m: unknown): void; onmessage: ((e: { data: unknown }) => void) | null; close(): void; outro?: C };
  const a: C = { onmessage: null, postMessage: (m) => a.outro?.onmessage?.({ data: m }), close() {} };
  const b: C = { onmessage: null, postMessage: (m) => b.outro?.onmessage?.({ data: m }), close() {} };
  a.outro = b;
  b.outro = a;
  return { a, b };
}

test("entre abas: tocar numa pausa a outra", () => {
  const par = canalPar();
  const aba1 = montar(() => par.a as never);
  const aba2 = montar(() => par.b as never);
  aba1.el.play();
  aba2.el.play();
  assert.equal(aba1.el.paused, true);
  assert.equal(aba2.el.paused, false);
  // Prévia na aba 1 pausa a aba 2; liberar a prévia não devolve a aba 2 (foi outra aba).
  const previa = new Falso();
  const liberar = aba1.camada.registrarPrevia(previa);
  previa.play();
  assert.equal(aba2.el.paused, true);
  liberar();
  assert.equal(aba2.el.paused, true);
  assert.equal(aba1.el.paused, true);
});
