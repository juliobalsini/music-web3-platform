"use client";

import { useSyncExternalStore } from "react";

import type { Papel } from "./papeis.ts";

// Papéis conquistados da conta, no cliente (#445): o menu (que já recebe a conta do servidor) publica; a aba Criar lê
// para esconder a linha "vire playlister" / "seu perfil de artista começa aqui" de quem já conquistou o papel.
let atuais: readonly Papel[] = [];
const ouvintes = new Set<() => void>();

export function publicarPapeis(papeis: readonly Papel[]) {
  if (papeis.join() === atuais.join()) return;
  atuais = [...papeis];
  for (const o of ouvintes) o();
}

function assinar(o: () => void) {
  ouvintes.add(o);
  return () => ouvintes.delete(o);
}

const VAZIO: readonly Papel[] = [];

export function usePapeis(): readonly Papel[] {
  return useSyncExternalStore(assinar, () => atuais, () => VAZIO);
}
