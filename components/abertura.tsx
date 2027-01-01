"use client";

import { useEffect, useState } from "react";

import { Logo } from "@/components/logo";

/**
 * Tela de abertura: logo inteiro, centralizado, no mesmo tamanho do ícone da splash do Android (transição contínua), por ~1,4 s na primeira visita da sessão.
 * Vem no HTML do servidor e pinta junto com a página; o script do <head> (`SCRIPT_ABERTURA`, lib/abertura.ts) a esconde por CSS
 * quando a sessão já a viu. A animação termina invisível; depois o componente sai do DOM. Nunca bloqueia toque (pointer-events: none).
 */
export function Abertura() {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    if (document.documentElement.getAttribute("data-abertura") === "vista") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a marca do <head> só existe no cliente
      setVisivel(false);
      return;
    }
    const t = setTimeout(() => setVisivel(false), 1400);
    return () => clearTimeout(t);
  }, []);
  if (!visivel) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="abertura"
      className="tema-escuro abertura pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-night-900"
    >
      {/* Mesma posição e proporção da splash do Android (ícone "any": logo a 64% do lado, centrado em 12 rem). */}
      <Logo className="h-auto w-[7.68rem] object-contain" prioridade />
    </div>
  );
}
