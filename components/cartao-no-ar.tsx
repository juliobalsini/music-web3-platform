"use client";
/* eslint-disable @next/next/no-img-element -- capa do bucket como fundo ambiente; sem otimizador (cota). */

import { PauseIcon as Pause, PlayIcon as Play, SkipBackIcon as SkipBack, SkipForwardIcon as SkipForward } from "@phosphor-icons/react";
import { useState } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { Capa } from "@/components/capa";
import { Equalizador } from "@/components/equalizador";
import { PainelFila } from "@/components/painel-fila";
import { usePlayer, useTempo } from "@/components/player-provider";
import { proximasDaFila } from "@/lib/player/fila";
import { capaGerada, formatDuracao, type FaixaListada, type Programa } from "@/lib/radio/rules";
import { cartaoDaFaixa } from "@/lib/compartilhar/cartao";

/** O selo "Ao vivo" só aparece com público de verdade (evita "1 ouvindo"). */
export const LIMITE_AO_VIVO = 10;

const botaoLado = "foco-claro flex size-14 items-center justify-center rounded-full bg-white/15 transition-colors duration-150 hover:bg-white/25";

const hora = (h: number) => `${String(h % 24).padStart(2, "0")}h`;

/** Fundo ambiente: a própria capa desfocada ou, sem capa, o par de cores da arte gerada. */
function Ambiente({ faixa }: { faixa: FaixaListada }) {
  const c = capaGerada(faixa.title);
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden" style={{ background: c.fundo }}>
      {faixa.hasCover && <img src={`/api/tracks/${faixa.id}/capa`} alt="" className="size-full scale-150 object-cover opacity-70 blur-3xl" />}
      <div className="absolute inset-0 bg-gradient-to-b from-night-900/10 via-night-900/40 to-night-900/85" />
    </div>
  );
}

/** Barra de progresso fina; isolada para só ela re-renderizar a cada tick do tempo. */
function Progresso() {
  const { atual, duracao } = useTempo();
  const pct = duracao > 0 ? Math.min(100, (atual / duracao) * 100) : 0;
  return (
    <div role="progressbar" aria-label="Progresso da faixa" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-1 overflow-hidden rounded-full bg-white/20">
      <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Cartão "No ar": destaque da Home, com a faixa, a nota do playlister e "A seguir" (3 faixas do fluxo). */
export function CartaoNoAr({
  faixa: sugerida,
  fila,
  continuo,
  atual,
  proximo,
  ouvindo = 0,
  destaque = false,
}: {
  faixa: FaixaListada;
  fila: FaixaListada[];
  continuo: boolean;
  atual: Programa | null;
  proximo: Programa | null;
  ouvindo?: number;
  /** Faixa recebida por link (#404): o navegador bloqueia autoplay, então o play fica em destaque (1 toque toca). */
  destaque?: boolean;
}) {
  const p = usePlayer();
  const [filaAberta, setFilaAberta] = useState(false);
  // Com algo tocando, o cartão espelha a faixa atual e a fila real do player; sem nada, a sugestão da rádio.
  const faixa = p.atual ?? sugerida;
  const tocandoAlgo = p.atual !== null;
  const tocando = tocandoAlgo && p.estado === "tocando";
  const aSeguir = tocandoAlgo ? proximasDaFila(p.fila, faixa.id, 3) : fila.filter((f) => f.id !== faixa.id).slice(0, 3);
  const filaDeToque = tocandoAlgo ? p.fila : fila;
  return (
    <section aria-label="No ar" className="tema-escuro relative isolate text-white flex flex-col gap-4 overflow-hidden rounded-3xl p-4 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
      <Ambiente key={faixa.id} faixa={faixa} />
      <div className="flex items-center justify-between gap-3 text-sm font-semibold text-white/80">
        <p className="truncate">{atual ? `${atual.title} · ${hora(atual.startHour)}–${hora(atual.endHour)}` : "Player On"}</p>
        <div className="flex shrink-0 items-center gap-2">
          {ouvindo >= LIMITE_AO_VIVO && (
            <p data-testid="ao-vivo" className="whitespace-nowrap text-brand">
              Ao vivo · {ouvindo} ouvindo
            </p>
          )}
          <BotaoCompartilhar
            escuro
            rotulo={`Compartilhar ${faixa.title}`}
            caminho={`/faixa/${faixa.id}?de=radio`}
            texto={`Tocando agora na radioOn: ${faixa.title} — ${faixa.artistName}`}
            cartao={cartaoDaFaixa(faixa)}
            arquivo={`radioon-${faixa.id}.jpg`}
          />
        </div>
      </div>
      <div key={faixa.id} className="ds-subir flex items-end gap-4">
        <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-36 !rounded-2xl shadow-[0_12px_24px_-10px_rgba(0,0,0,0.7)]" />
        <div className="min-w-0 flex-1 pb-1">
          <p className="flex items-start gap-2 text-2xl font-bold leading-tight text-balance">
            <span data-testid="titulo-no-ar" className="line-clamp-3 min-w-0 break-words">{faixa.title}</span>
            {tocando && <Equalizador />}
          </p>
          <p className="truncate text-sm text-white/80">
            {faixa.artistName}
            {atual?.curatorName ? ` · curadoria de ${atual.curatorName}` : ""}
          </p>
        </div>
      </div>
      {tocandoAlgo && <Progresso />}
      {tocandoAlgo ? (
        <div className="flex items-center justify-center gap-6" role="group" aria-label="Controles">
          <button type="button" onClick={p.anterior} aria-label="Faixa anterior" className={botaoLado}>
            <SkipBack weight="fill" className="size-6 text-white" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="play"
            onClick={p.alternar}
            disabled={p.estado === "carregando"}
            aria-label={tocando ? `Pausar ${faixa.title}` : `Tocar ${faixa.title}`}
            className="foco-claro flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-night-900 shadow-[0_8px_16px_-8px_rgba(232,154,60,0.8)] transition-transform duration-150 active:scale-95 disabled:opacity-70 motion-reduce:transition-none"
          >
            {tocando ? <Pause weight="fill" className="size-7 text-night-900" aria-hidden="true" /> : <Play weight="fill" className="size-7 text-night-900" aria-hidden="true" />}
          </button>
          <button type="button" onClick={p.proxima} aria-label="Próxima faixa" className={botaoLado}>
            <SkipForward weight="fill" className="size-6 text-white" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          data-testid="play"
          data-destaque={destaque || undefined}
          onClick={() => p.tocar(faixa, fila, continuo)}
          aria-label={`Ouvir agora ${faixa.title}`}
          className={`foco-claro flex h-14 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-brand to-brand-2 font-bold text-night-900 shadow-[0_8px_16px_-8px_rgba(232,154,60,0.8)] ${destaque ? "ring-4 ring-white/80 ring-offset-2 ring-offset-transparent" : ""}`}
        >
          <Play weight="fill" className="size-6 text-night-900" aria-hidden="true" />
          Ouvir agora
        </button>
      )}
      {faixa.note && (
        <p className="text-pretty rounded-xl bg-night-900/50 px-3 py-2 text-sm text-white/90">
          <span className="font-semibold text-brand">{faixa.playlister ?? "Playlister"}: </span>
          {faixa.note}
        </p>
      )}
      {(aSeguir.length > 0 || (tocandoAlgo && p.fila.length > 1)) && (
        <div aria-label="A seguir" role="group" className="flex flex-col">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white/90">A seguir</h2>
            {tocandoAlgo && (
              <button type="button" onClick={() => setFilaAberta(true)} className="flex min-h-11 items-center px-1 text-sm font-semibold text-brand underline-offset-2 hover:underline">
                Ver fila
              </button>
            )}
          </div>
          <ul className="flex flex-col">
            {aSeguir.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => (tocandoAlgo ? p.tocar(f) : p.tocar(f, filaDeToque, continuo))}
                  aria-label={`Pular para ${f.title}, ${f.artistName}, ${formatDuracao(f.durationSec)}`}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left hover:bg-white/10"
                >
                  <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{f.title}</span>{" "}
                    <span className="block truncate text-xs text-white/75">{f.artistName}</span>
                  </span>{" "}
                  <span className="text-xs tabular-nums text-white/75">{formatDuracao(f.durationSec)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 text-xs text-white/80">
        {proximo && (
          <span className="truncate">
            Próximo programa: {proximo.title} · {hora(proximo.startHour)}
          </span>
        )}
      </div>
      {tocandoAlgo && <PainelFila aberto={filaAberta} aoFechar={() => setFilaAberta(false)} />}
    </section>
  );
}
