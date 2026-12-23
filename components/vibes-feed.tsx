"use client";

import { HeartIcon as Coracao } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoSeguir } from "@/components/botao-seguir";
import { Capa } from "@/components/capa";
import { usePlayer } from "@/components/player-provider";
import type { FaixaListada } from "@/lib/radio/rules";

const lateral = "flex size-12 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur";

function Card({ faixa, fila }: { faixa: FaixaListada; fila: FaixaListada[] }) {
  const p = usePlayer();
  const ref = useRef<HTMLElement>(null);
  const tocar = useRef(p.tocar);
  useEffect(() => {
    tocar.current = p.tocar;
  });
  // A música toca ao entrar no card (≥ 60 % visível); sair de Vibes e a estação retomar entram na fatia 2.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && tocar.current(faixa, fila, false), { threshold: 0.6 });
    o.observe(el);
    return () => o.disconnect();
  }, [faixa, fila]);
  const curtida = p.reacoes.like.has(faixa.id);
  return (
    <article ref={ref} data-testid="vibes-card" aria-label={faixa.title} className="tema-escuro relative flex h-[calc(100svh-var(--nav-h)-8.5rem)] min-h-[26rem] snap-start snap-always flex-col justify-end overflow-hidden rounded-2xl bg-fundo-2 text-white">
      <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="absolute inset-0 size-full !rounded-none" cobrir />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <div className="relative flex items-end justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Link href={`/perfil/${faixa.artistId}`} translate="no" className="foco-claro inline-flex min-h-11 items-center truncate text-sm font-semibold underline-offset-2 hover:underline">{faixa.artistName}</Link>
          <Link href={`/faixa/${faixa.id}`} translate="no" className="foco-claro truncate text-xl font-bold">{faixa.title}</Link>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-2">
          <BotaoSeguir id={faixa.artistId} seguindo={false} />
          <button type="button" aria-pressed={curtida} aria-label={curtida ? "Descurtir" : "Curtir"} onClick={() => void p.reagir("like", faixa.id)} className={`foco-claro ${lateral} ${curtida ? "text-brand" : ""}`}>
            <Coracao className="size-6" weight={curtida ? "fill" : "regular"} aria-hidden="true" />
          </button>
          <BotaoCompartilhar caminho={`/faixa/${faixa.id}`} texto={`${faixa.title} · ${faixa.artistName}`} escuro discreto />
        </div>
      </div>
    </article>
  );
}

/** Feed vertical de Vibes (#475): um card por tela, deslizar para cima = próximo. */
export function VibesFeed({ faixas }: { faixas: FaixaListada[] }) {
  return (
    <div data-testid="vibes-feed" className="flex max-h-[calc(100svh-var(--nav-h)-8.5rem)] snap-y snap-mandatory flex-col gap-3 overflow-y-auto overscroll-contain">
      {faixas.map((f) => (
        <Card key={f.id} faixa={f} fila={faixas} />
      ))}
    </div>
  );
}
