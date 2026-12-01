"use client";

import { useSyncExternalStore } from "react";

import type { FaixaListada } from "../radio/rules.ts";

/** Abertura do painel do equalizador (player cheio e Configurações › Som). `amostra`: faixa para ouvir se nada toca. */
type Estado = { aberto: boolean; amostra: FaixaListada | null };
let estado: Estado = { aberto: false, amostra: null };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((cb) => cb());

export function abrirEq(amostra: FaixaListada | null = null) {
  estado = { aberto: true, amostra };
  avisar();
}

export function fecharEq() {
  estado = { ...estado, aberto: false };
  avisar();
}

const assinar = (cb: () => void) => {
  ouvintes.add(cb);
  return () => ouvintes.delete(cb);
};
const FECHADO: Estado = { aberto: false, amostra: null };

export function usePainelEq(): Estado {
  return useSyncExternalStore(assinar, () => estado, () => FECHADO);
}
