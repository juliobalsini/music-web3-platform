"use client";

import { useEffect } from "react";

import { usePlayer } from "@/components/player-provider";
import { botao } from "@/components/ui";
import type { FaixaListada } from "@/lib/radio/rules";

/** Liga a capa com luz (#441) no player cheio enquanto esta rota de protótipo está aberta. */
export function PrototipoLuz({ faixas }: { faixas: FaixaListada[] }) {
  const { tocar, abrir } = usePlayer();
  useEffect(() => {
    document.documentElement.dataset.prototipo = "luz";
    return () => { delete document.documentElement.dataset.prototipo; };
  }, []);
  const primeira = faixas[0];
  if (!primeira) return null;
  return (
    <button type="button" className={botao} data-testid="abrir-prototipo-luz" onClick={() => { tocar(primeira, faixas); abrir(true); }}>
      Tocar e abrir o player
    </button>
  );
}
