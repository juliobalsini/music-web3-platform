"use client";

import { useEffect, useState, type ComponentProps } from "react";

import { SobreTudo } from "@/components/sobre-tudo";

// O painel de compartilhar (prévia, cartão, redes, login contextual) só aparece depois de um toque: sai do JS inicial
// da Home e das páginas de consumo (DECISIONS 215). Import manual em vez de `next/dynamic`, como no visualizador de
// stories: sem Suspense, a troca não depende de timers (relógio congelado nos E2E).
type Painel = typeof import("@/components/story-paineis").PainelCompartilharAlvo;
let cache: Painel | null = null;
const carregar = () =>
  import("@/components/story-paineis").then((m) => {
    cache = m.PainelCompartilharAlvo;
    return cache;
  });

/** Começa a baixar o painel no primeiro toque ou foco do botão, antes do clique terminar. */
export const precarregarCompartilhar = () => void carregar();

/**
 * Camada por cima de tudo com o painel de compartilhar (mesmas props do `PainelCompartilharAlvo`). Enquanto o módulo
 * baixa (primeiro uso), nada aparece; Esc e o X do painel fecham como antes.
 */
export function PainelCompartilharSobDemanda({ className, ...props }: ComponentProps<Painel> & { className?: string }) {
  const [Componente, setComponente] = useState<Painel | null>(() => cache);
  useEffect(() => {
    if (Componente) return;
    let vivo = true;
    carregar().then((c) => vivo && setComponente(() => c));
    return () => {
      vivo = false;
    };
  }, [Componente]);
  if (!Componente) return null;
  return (
    <SobreTudo className={className}>
      <Componente {...props} />
    </SobreTudo>
  );
}
