"use client";

import { PauseIcon as Pause, PlayIcon as Play } from "@phosphor-icons/react";

import { usePlayer } from "@/components/player-provider";
import type { FaixaListada } from "@/lib/radio/rules";

/** Play redondo do perfil do artista (#274): toca as populares em ordem; se uma delas já toca, o mesmo toque pausa. */
export function BotaoTocarArtista({ faixas, nome }: { faixas: FaixaListada[]; nome: string }) {
  const { atual, estado, tocar } = usePlayer();
  const primeira = faixas[0];
  if (!primeira) return null;
  const daLista = !!atual && faixas.some((f) => f.id === atual.id);
  const tocando = daLista && estado === "tocando";
  return (
    <button
      type="button"
      data-testid="tocar-artista"
      aria-label={`${tocando ? "Pausar" : "Tocar"} ${nome}`}
      onClick={() => tocar(daLista && atual ? (faixas.find((f) => f.id === atual.id) ?? primeira) : primeira, faixas)}
      className="foco-claro flex size-14 shrink-0 items-center justify-center rounded-full bg-[var(--ds-destaque)] text-sobre-destaque shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6)] transition-transform duration-[var(--ds-mov-rapido)] active:scale-95"
    >
      {tocando ? <Pause weight="fill" className="size-6" aria-hidden="true" /> : <Play weight="fill" className="size-6" aria-hidden="true" />}
    </button>
  );
}
