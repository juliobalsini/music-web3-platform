"use client";

import { PauseIcon as Pause, PlayIcon as Play, SkipForwardIcon as SkipForward } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

import { useLoginContextual } from "@/components/login-contextual";

import { Capa } from "@/components/capa";
import { usePlayer, useTempo } from "@/components/player-provider";
import { acaoDoDeslize } from "@/lib/player/fila";

/** Reduzir animações (preferência do app ou do sistema): o gesto vale, mas a capa não acompanha o dedo. */
function movimentoReduzido() {
  return document.documentElement.dataset.movimento === "reduzido" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Mini player fixo (acima da navegação inferior), persistente entre páginas. Toque abre o player cheio; deslizar na faixa
 * para a direita volta (mesma regra do "anterior") e para a esquerda avança, com a capa acompanhando o dedo.
 */
export function MiniPlayer() {
  const { atual, estado, alternar, proxima, anterior, abrir } = usePlayer();
  const { atual: t, duracao } = useTempo();
  const inicio = useRef<{ id: number; x: number; y: number } | null>(null);
  const deslizou = useRef(false);
  const [dx, setDx] = useState(0);
  const { conta, pedirLogin } = useLoginContextual();
  const [aviso, setAviso] = useState(false);
  // Visitante que ganha pontos: um aviso discreto, no máximo uma vez por sessão, que some sozinho.
  useEffect(() => {
    if (conta !== false) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const aoGanhar = () => {
      try {
        if (sessionStorage.getItem("radioon:aviso-pontos")) return;
        sessionStorage.setItem("radioon:aviso-pontos", "1");
      } catch {
        /* sem armazenamento: pode repetir */
      }
      setAviso(true);
      timer = setTimeout(() => setAviso(false), 6000);
    };
    window.addEventListener("radioon:pontos", aoGanhar);
    return () => {
      window.removeEventListener("radioon:pontos", aoGanhar);
      clearTimeout(timer);
    };
  }, [conta]);
  if (!atual) return null;

  function aoPressionar(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    inicio.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    deslizou.current = false;
  }
  function aoMover(e: React.PointerEvent<HTMLButtonElement>) {
    const i = inicio.current;
    if (!i || i.id !== e.pointerId) return;
    const d = e.clientX - i.x;
    if (!deslizou.current && Math.abs(d) > 10 && Math.abs(d) > Math.abs(e.clientY - i.y)) {
      deslizou.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (deslizou.current && !movimentoReduzido()) setDx(Math.max(-120, Math.min(120, d)));
  }
  function aoSoltar(e: React.PointerEvent<HTMLButtonElement>) {
    const i = inicio.current;
    inicio.current = null;
    setDx(0);
    if (!i || i.id !== e.pointerId || !deslizou.current) return;
    const acao = acaoDoDeslize(e.clientX - i.x, e.clientY - i.y);
    if (acao === "anterior") anterior();
    else if (acao === "proxima") proxima();
  }

  const tocando = estado === "tocando";
  const apoio = estado === "limite" ? "Limite diário atingido" : estado === "erro" ? "Não foi possível tocar" : atual.artistName;
  const pct = duracao > 0 ? Math.min(100, (t / duracao) * 100) : 0;
  return (
    <div
      data-testid="mini-player"
      data-mini-player
      className="fixed inset-x-2 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom)+0.5rem)] z-30 mx-auto max-w-md overflow-hidden rounded-xl bg-fundo-2 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.6)] ring-1 ring-tinta/10"
    >
      {aviso && (
        <button
          type="button"
          role="status"
          data-testid="aviso-pontos"
          onClick={() => pedirLogin("Entre para guardar seus pontos")}
          className="block w-full bg-brand/15 px-3 py-1.5 text-left text-xs font-semibold text-tinta"
        >
          Entre para guardar seus pontos
        </button>
      )}
      <div className="flex items-center gap-1 pr-1">
        <button
          type="button"
          data-testid="mini-faixa"
          onClick={() => {
            // O clique que encerra um deslize não abre o player.
            if (deslizou.current) deslizou.current = false;
            else abrir(true);
          }}
          onPointerDown={aoPressionar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={() => {
            inicio.current = null;
            setDx(0);
          }}
          aria-label={`Abrir player: ${atual.title}, ${apoio}`}
          className="flex min-h-14 min-w-0 flex-1 touch-pan-y items-center gap-3 p-2 text-left select-none"
        >
          <span
            className={`flex min-w-0 items-center gap-3 ${dx === 0 ? "transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none" : ""}`}
            style={dx ? { transform: `translateX(${dx}px)`, opacity: 1 - Math.abs(dx) / 240 } : undefined}
          >
            <Capa id={atual.id} title={atual.title} hasCover={atual.hasCover} className="size-10" />
            <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{atual.title}</span>{" "}
            <span className="block truncate text-xs text-tinta/70">{apoio}</span>
          </span>
          </span>
        </button>
        <button
          type="button"
          onClick={alternar}
          disabled={estado === "carregando"}
          aria-label={tocando ? "Pausar" : "Tocar"}
          className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-sobre-destaque disabled:opacity-60"
        >
          {tocando ? <Pause weight="fill" className="size-5 text-sobre-destaque" aria-hidden="true" /> : <Play weight="fill" className="size-5 text-sobre-destaque" aria-hidden="true" />}
        </button>
        <button type="button" onClick={proxima} aria-label="Próxima faixa" className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-tinta/10">
          <SkipForward weight="fill" className="size-5 text-tinta" aria-hidden="true" />
        </button>
      </div>
      <div aria-hidden="true" className="h-0.5 bg-tinta/10">
        <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
