"use client";

import { PauseIcon as Pause, PlayIcon as Play } from "@phosphor-icons/react";

import { Capa } from "@/components/capa";
import { usePlayer } from "@/components/player-provider";
import { formatContagem, type FaixaListada } from "@/lib/radio/rules";

/** "Ouça primeiro" (#323): a faixa escolhida pelo artista (ou a mais tocada) em cartão grande; o toque toca. */
export function OucaPrimeiro({ faixa, fila }: { faixa: FaixaListada; fila: FaixaListada[] }) {
  const { atual, estado, tocar } = usePlayer();
  const tocando = atual?.id === faixa.id && estado === "tocando";
  return (
    <section aria-labelledby="titulo-ouca-primeiro" data-testid="ouca-primeiro" className="flex flex-col gap-2">
      <h2 id="titulo-ouca-primeiro" className="text-lg font-bold">Ouça primeiro</h2>
      <button
        type="button"
        onClick={() => tocar(faixa, fila)}
        aria-label={`${tocando ? "Pausar" : "Tocar"} ${faixa.title}`}
        className="foco-claro group flex w-full items-center gap-4 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-3 text-left transition-colors duration-[var(--ds-mov-rapido)] hover:bg-[var(--ds-surface-2)]"
      >
        <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-20 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)]" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="line-clamp-2 break-words text-lg font-bold leading-tight text-[var(--ds-texto)]">{faixa.title}</span>
          <span className="text-sm tabular-nums text-[var(--ds-texto-2)]">{formatContagem(faixa.plays)} {faixa.plays === 1 ? "escuta" : "escutas"}</span>
        </span>
        <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[var(--ds-destaque)] text-sobre-destaque transition-transform duration-[var(--ds-mov-rapido)] group-active:scale-95">
          {tocando ? <Pause weight="fill" className="size-6" aria-hidden="true" /> : <Play weight="fill" className="size-6" aria-hidden="true" />}
        </span>
      </button>
    </section>
  );
}
