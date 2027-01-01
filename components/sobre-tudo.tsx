"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Camada por cima de tudo (#385): vai direto ao <body> (nenhum contêiner com z-index ou transform a prende abaixo do
 * mini player) e, enquanto aberta, o mini player some. Dentro de um <dialog> aberto (player cheio) não usar: o
 * diálogo fica na camada superior e já cobre a página.
 */
export function SobreTudo({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o <body> só existe no navegador
    setAlvo(document.body);
    const raiz = document.documentElement;
    raiz.dataset.sobreposto = String(Number(raiz.dataset.sobreposto ?? 0) + 1);
    return () => {
      const n = Number(raiz.dataset.sobreposto ?? 1) - 1;
      if (n > 0) raiz.dataset.sobreposto = String(n);
      else delete raiz.dataset.sobreposto;
    };
  }, []);
  return alvo ? createPortal(<div data-testid="sobre-tudo" className={`fixed inset-0 z-[60] ${className}`}>{children}</div>, alvo) : null;
}
