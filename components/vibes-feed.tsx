"use client";

import { HeartIcon as Coracao, PlayIcon as Play } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoSeguir } from "@/components/botao-seguir";
import { Capa } from "@/components/capa";
import { usePlayer, useTempo } from "@/components/player-provider";
import type { FaixaListada } from "@/lib/radio/rules";

/** Ações discretas na lateral (#497): só o ícone (24 px) com sombra, sem disco; área de toque de 44 px. */
const lateral = "flex size-11 items-center justify-center rounded-full text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] transition-colors hover:text-white";

/** Barra fina de progresso do card ativo (só ele assina o relógio do player). */
function Progresso() {
  const { atual, duracao } = useTempo();
  const pct = duracao > 0 ? Math.min(100, (atual / duracao) * 100) : 0;
  return (
    <span aria-hidden="true" data-testid="vibes-progresso" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25">
      <span className="block h-full bg-brand" style={{ width: `${pct}%` }} />
    </span>
  );
}

function Card({ faixa, fila, seguindo, perto, aoEntrar }: { faixa: FaixaListada; fila: FaixaListada[]; seguindo: boolean; perto: boolean; aoEntrar: () => void }) {
  const p = usePlayer();
  const ref = useRef<HTMLElement>(null);
  const tocar = useRef(p.tocar);
  const entrar = useRef(aoEntrar);
  useEffect(() => {
    tocar.current = p.tocar;
    entrar.current = aoEntrar;
  });
  // O card é o player: a música toca ao entrar no card (≥ 60 % visível), respeitando a camada única de áudio.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        entrar.current();
        tocar.current(faixa, fila, false);
      },
      { threshold: 0.6 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, [faixa, fila]);
  const curtida = p.reacoes.like.has(faixa.id);
  const ativo = p.atual?.id === faixa.id;
  const tocando = ativo && p.estado === "tocando";
  return (
    <article
      ref={ref}
      data-testid="vibes-card"
      aria-label={`${faixa.title}, ${faixa.artistName}`}
      className="relative flex h-full w-full shrink-0 snap-start snap-always flex-col justify-end overflow-hidden bg-black text-white"
    >
      {/* Os 2 cards perto da tela carregam já (pré-carregar o próximo); os demais, só ao chegar perto. */}
      <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="absolute inset-0 size-full !rounded-none" cobrir glifoContido prioridade={perto} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/20" />
      <button
        type="button"
        onClick={() => (ativo ? p.alternar() : p.tocar(faixa, fila, false))}
        aria-label={tocando ? `Pausar ${faixa.title}` : `Tocar ${faixa.title}`}
        className="foco-claro absolute inset-0 flex items-center justify-center"
      >
        {ativo && !tocando && (
          <span className="flex size-14 items-center justify-center rounded-full bg-black/40 backdrop-blur">
            <Play className="size-6" weight="fill" aria-hidden="true" />
          </span>
        )}
      </button>
      {/* Escala do mini player e do perfil do artista (#497): título 18 px, nome 14 px, Seguir em pílula ao lado do nome. */}
      <div className="pointer-events-none relative flex items-end justify-between gap-2 px-4 pb-3">
        <div className="pointer-events-auto flex min-w-0 flex-col">
          <Link href={`/faixa/${faixa.id}`} translate="no" className="foco-claro block truncate text-lg leading-6 font-semibold drop-shadow">
            {faixa.title}
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <Link href={`/perfil/${faixa.artistId}`} translate="no" className="foco-claro inline-flex min-h-11 min-w-0 items-center truncate text-sm font-medium text-white/85 underline-offset-2 hover:underline">
              {faixa.artistName}
            </Link>
            <div className="shrink-0">
              <BotaoSeguir id={faixa.artistId} seguindo={seguindo} compacto />
            </div>
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-1 pb-0.5">
          <button type="button" aria-pressed={curtida} aria-label={curtida ? "Descurtir" : "Curtir"} onClick={() => void p.reagir("like", faixa.id)} className={`foco-claro ${lateral} ${curtida ? "!text-brand" : ""}`}>
            <Coracao className="size-6" weight={curtida ? "fill" : "regular"} aria-hidden="true" />
          </button>
          <BotaoCompartilhar caminho={`/faixa/${faixa.id}`} texto={`${faixa.title} · ${faixa.artistName}`} escuro discreto icone="size-6 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
        </div>
      </div>
      {ativo && <Progresso />}
    </article>
  );
}

/**
 * Vibes (#475): imersivo, um card por tela de ponta a ponta (do topo até a barra de abas), rolagem com encaixe. Em Vibes
 * o topo e o mini player saem de cena (`data-vibes` no <html>); ao sair, o mini player volta com a faixa que tocava.
 */
export function VibesFeed({ faixas, seguidos }: { faixas: FaixaListada[]; seguidos: string[] }) {
  const [ativo, setAtivo] = useState(0);
  const seg = new Set(seguidos);
  useEffect(() => {
    document.documentElement.setAttribute("data-vibes", "");
    return () => document.documentElement.removeAttribute("data-vibes");
  }, []);
  return (
    <div className="tema-escuro fixed inset-x-0 top-0 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))] z-[35] bg-black">
      <div data-testid="vibes-feed" className="mx-auto flex h-full max-w-md snap-y snap-mandatory flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {faixas.map((f, i) => (
          <Card key={f.id} faixa={f} fila={faixas} seguindo={seg.has(f.artistId)} perto={i <= ativo + 1} aoEntrar={() => setAtivo(i)} />
        ))}
      </div>
    </div>
  );
}
