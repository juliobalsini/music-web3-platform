"use client";

import { ArrowDownIcon as ArrowDown, ArrowUpIcon as ArrowUp, DotsSixVerticalIcon as GripVertical, XIcon as X } from "@phosphor-icons/react";
import { useRef, useState } from "react";

import { Capa } from "@/components/capa";
import { usePlayer } from "@/components/player-provider";
import { PainelInferior } from "@/components/ds/interativos";
import { formatDuracao } from "@/lib/radio/rules";

const ALTURA = 64; // altura de cada linha (px), usada para calcular a posição ao arrastar
const LIMITE_REMOVER = 80;

/** Fila completa: toque para tocar, arraste a alça (ou use ↑/↓) para reordenar, deslize para o lado ou ✕ para remover. */
export function PainelFila({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const p = usePlayer();
  const [arrasto, setArrasto] = useState<{ id: string; de: number; dy: number } | null>(null);
  const [desliz, setDesliz] = useState<{ id: string; dx: number } | null>(null);
  const inicio = useRef({ x: 0, y: 0 });

  const iniciarArrasto = (e: React.PointerEvent, id: string, de: number) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    inicio.current = { x: e.clientX, y: e.clientY };
    setArrasto({ id, de, dy: 0 });
  };
  const arrastar = (e: React.PointerEvent) => arrasto && setArrasto({ ...arrasto, dy: e.clientY - inicio.current.y });
  const soltar = () => {
    if (arrasto) {
      const para = Math.max(0, Math.min(p.fila.length - 1, arrasto.de + Math.round(arrasto.dy / ALTURA)));
      p.moverNaFila(arrasto.de, para);
    }
    setArrasto(null);
  };
  const iniciarDesliz = (e: React.PointerEvent, id: string) => {
    inicio.current = { x: e.clientX, y: e.clientY };
    setDesliz({ id, dx: 0 });
  };
  const deslizar = (e: React.PointerEvent) => desliz && setDesliz({ ...desliz, dx: e.clientX - inicio.current.x });
  const terminarDesliz = () => {
    if (desliz && Math.abs(desliz.dx) > LIMITE_REMOVER) p.removerDaFila(desliz.id);
    setDesliz(null);
  };

  return (
    <PainelInferior aberto={aberto} aoFechar={aoFechar} titulo="Fila">
      <ul data-testid="fila-completa" className="flex max-h-[60vh] flex-col overflow-y-auto">
        {p.fila.map((f, i) => {
          const tocando = f.id === p.atual?.id;
          const movendo = arrasto?.id === f.id;
          const dx = desliz?.id === f.id ? desliz.dx : 0;
          return (
            <li
              key={f.id}
              className="flex touch-pan-y items-center gap-1 bg-[var(--ds-bg)]"
              style={{ transform: movendo ? `translateY(${arrasto.dy}px)` : dx ? `translateX(${dx}px)` : undefined, opacity: dx ? 1 - Math.min(0.6, Math.abs(dx) / 200) : 1 }}
              onPointerDown={(e) => !tocando && iniciarDesliz(e, f.id)}
              onPointerMove={deslizar}
              onPointerUp={terminarDesliz}
              onPointerCancel={() => setDesliz(null)}
            >
              <button
                type="button"
                onClick={() => {
                  p.tocar(f);
                  aoFechar();
                }}
                aria-current={tocando ? "true" : undefined}
                aria-label={`${tocando ? "Tocando agora: " : "Tocar "}${f.title}, ${f.artistName}, ${formatDuracao(f.durationSec)}`}
                className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-xl px-1 text-left"
              >
                <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-11" />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-semibold ${tocando ? "text-brand" : ""}`}>{f.title}</span>
                  <span className="block truncate text-xs opacity-75">{f.artistName}</span>
                </span>
                <span className="text-xs tabular-nums opacity-75">{formatDuracao(f.durationSec)}</span>
              </button>
              <button type="button" disabled={i === 0} onClick={() => p.moverNaFila(i, i - 1)} aria-label={`Subir ${f.title}`} className="grid size-9 place-items-center rounded-full disabled:opacity-30">
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button type="button" disabled={i === p.fila.length - 1} onClick={() => p.moverNaFila(i, i + 1)} aria-label={`Descer ${f.title}`} className="grid size-9 place-items-center rounded-full disabled:opacity-30">
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
              <span
                aria-hidden="true"
                onPointerDown={(e) => iniciarArrasto(e, f.id, i)}
                onPointerMove={arrastar}
                onPointerUp={soltar}
                onPointerCancel={() => setArrasto(null)}
                className="grid size-9 cursor-grab touch-none place-items-center opacity-60"
              >
                <GripVertical className="size-4" aria-hidden="true" />
              </span>
              {!tocando && (
                <button type="button" onClick={() => p.removerDaFila(f.id)} aria-label={`Remover ${f.title} da fila`} className="grid size-9 place-items-center rounded-full">
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {p.fila.length === 0 && <p className="text-sm opacity-75">A fila está vazia.</p>}
    </PainelInferior>
  );
}
