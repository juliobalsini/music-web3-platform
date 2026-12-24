"use client";

import { Prateleira, Trilho } from "@/components/ds/interativos";
import { PauseIcon as Pause, PlayIcon as Play } from "@phosphor-icons/react";

import { Capa } from "@/components/capa";
import { usePlayer } from "@/components/player-provider";
import type { FaixaListada } from "@/lib/radio/rules";

/** Carrossel horizontal de cartões visuais de faixa: capa grande com play, título e artista. `numerar`: posição sobre a capa (Top 5). */
export function CarrosselFaixas({ titulo, dica, faixas, numerar = false, testId, nivel }: { nivel?: 2 | 3; titulo: string; dica?: string; faixas: FaixaListada[]; numerar?: boolean; testId?: string }) {
  const { atual, estado, tocar } = usePlayer();
  if (faixas.length === 0) return null;
  return (
    <Prateleira nivel={nivel} titulo={titulo} apoio={dica} total={faixas.length} data-testid={testId}>
      <Trilho visiveis={2}>
        {faixas.map((f, i) => {
          const tocando = atual?.id === f.id && estado === "tocando";
          return (
            <li key={f.id} className="snap-start">
              <button
                type="button"
                onClick={() => tocar(f, faixas)}
                aria-label={`${numerar ? `${i + 1}. ` : ""}${tocando ? "Pausar" : "Tocar"} ${f.title}, ${f.artistName}`}
                className="flex w-full flex-col gap-1.5 rounded-xl text-left"
              >
                <span className="relative block">
                  <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="aspect-square w-full !rounded-xl" />
                  {numerar && (
                    <span aria-hidden="true" className="absolute bottom-1.5 left-2 text-4xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgb(0_0_0/0.6)] tabular-nums">
                      {i + 1}
                    </span>
                  )}
                  <span aria-hidden="true" className="absolute bottom-2 right-2 flex size-10 items-center justify-center rounded-full bg-brand text-sobre-destaque shadow-lg">
                    {tocando ? <Pause weight="fill" className="size-5 text-sobre-destaque" aria-hidden="true" /> : <Play weight="fill" className="size-5 text-sobre-destaque" aria-hidden="true" />}
                  </span>
                </span>
                <span className="line-clamp-2 text-sm font-semibold leading-tight">{f.title}</span>{" "}
                <span className="truncate text-xs text-tinta/70">{f.artistName}</span>
              </button>
            </li>
          );
        })}
      </Trilho>
    </Prateleira>
  );
}
