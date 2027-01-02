"use client";
/* eslint-disable @next/next/no-img-element -- capa do bucket como fundo ambiente; sem otimizador (cota). */

import { PauseIcon as Pause, PlayIcon as Play, SkipBackIcon as SkipBack, SkipForwardIcon as SkipForward } from "@phosphor-icons/react";
import { useState } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { Capa } from "@/components/capa";
import { Equalizador } from "@/components/equalizador";
import { usePlayer, useTempo } from "@/components/player-provider";
import { proximasDaFila } from "@/lib/player/fila";
import { capaGerada, formatDuracao, type FaixaListada, type Programa } from "@/lib/radio/rules";
import { cartaoDaFaixa } from "@/lib/compartilhar/cartao-dados";
import { sobDemanda } from "@/lib/sob-demanda";

// A fila completa só baixa ao tocar em "Ver fila" (DECISIONS 216).
const filaCompleta = sobDemanda(() => import("@/components/painel-fila"));

/** O selo "Ao vivo" só aparece com público de verdade (evita "1 ouvindo"). */
export const LIMITE_AO_VIVO = 10;

const hora = (h: number) => `${String(h % 24).padStart(2, "0")}h`;

/** Fundo ambiente: a própria capa desfocada ou, sem capa, o par de cores da arte gerada. */
function Ambiente({ faixa }: { faixa: FaixaListada }) {
  const c = capaGerada(faixa.title);
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden" style={{ background: c.fundo }}>
      {faixa.hasCover && <img src={`/api/tracks/${faixa.id}/capa`} alt="" className="size-full scale-150 object-cover opacity-70 blur-3xl" />}
      <div className="absolute inset-0 bg-gradient-to-b from-night-900/20 via-night-900/50 to-night-900/85" />
    </div>
  );
}

/**
 * Linha do tempo fina, sempre no lugar (4 px): parada fica vazia e oculta para leitores de tela, assim o cartão não
 * muda de altura ao dar play (#436). Isolado para só ele re-renderizar a cada tick.
 */
function Progresso({ ativo }: { ativo: boolean }) {
  const { atual, duracao } = useTempo();
  const pct = ativo && duracao > 0 ? Math.min(100, (atual / duracao) * 100) : 0;
  return (
    <div
      role={ativo ? "progressbar" : undefined}
      aria-hidden={ativo ? undefined : true}
      aria-label={ativo ? "Progresso da faixa" : undefined}
      aria-valuemin={ativo ? 0 : undefined}
      aria-valuemax={ativo ? 100 : undefined}
      aria-valuenow={ativo ? Math.round(pct) : undefined}
      className="h-1 overflow-hidden rounded-full bg-white/20"
    >
      <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
    </div>
  );
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Tempo decorrido e total, sempre no lugar (parado mostra 0:00) para o cartão não mudar de altura. */
function Tempos({ ativo, total }: { ativo: boolean; total: number | null }) {
  const { atual, duracao } = useTempo();
  const t = ativo && duracao > 0 ? duracao : (total ?? 0);
  return (
    <p aria-hidden="true" className="flex justify-between text-xs tabular-nums text-white/60">
      <span>{mmss(ativo ? atual : 0)}</span>
      <span>{t > 0 ? mmss(t) : "--:--"}</span>
    </p>
  );
}

/**
 * Player On v2 (#436, checkpoint de design): a capa manda (140 px) e os controles ⏮ ▶ ⏭ (play de 56 px) ficam em linha própria abaixo (#455);
 * título (20 px, até 2 linhas) e artista abaixo; compartilhar é só um ícone na linha do rótulo. Respiros em 4/8 px:
 * cartão com 20 px por dentro e cantos de 24 px; "A seguir" com capas de 48 px e 12 px entre linhas. O `mt` de 18 px +
 * os 6 px de base do topo (`components/cabecalho.tsx`, h-14 com pb-1.5) = 24 px entre a marca/foto e o cartão.
 */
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
  const modFila = filaCompleta.useModulo(filaAberta);
  const faixa = p.atual ?? sugerida;
  const tocandoAlgo = p.atual !== null;
  const tocando = tocandoAlgo && p.estado === "tocando";
  const aSeguir = tocandoAlgo ? proximasDaFila(p.fila, faixa.id, 3) : fila.filter((f) => f.id !== faixa.id).slice(0, 3);
  const filaDeToque = tocandoAlgo ? p.fila : fila;
  const play = () => (tocandoAlgo ? p.alternar() : p.tocar(faixa, fila, continuo));
  return (
    <section
      aria-label="No ar"
      data-testid="cartao-no-ar"
      className="tema-escuro relative isolate mt-[18px] flex flex-col gap-4 overflow-hidden rounded-3xl p-5 text-white shadow-[0_16px_32px_-16px_rgba(0,0,0,0.7)]"
    >
      <Ambiente key={faixa.id} faixa={faixa} />
      {/* Rótulo e compartilhar na mesma linha; o ícone não tem fundo (o peso do canto é da foto do perfil). */}
      <div className="-my-3 -mr-3 flex min-h-11 items-center justify-between gap-3 text-sm font-semibold text-white/80">
        <p className="truncate">{atual ? `${atual.title} · ${hora(atual.startHour)}–${hora(atual.endHour)}` : "Player On"}</p>
        <div className="flex shrink-0 items-center gap-1">
          {ouvindo >= LIMITE_AO_VIVO && (
            <p data-testid="ao-vivo" className="whitespace-nowrap text-brand">
              Ao vivo · {ouvindo} ouvindo
            </p>
          )}
          <BotaoCompartilhar
            escuro
            discreto
            rotulo={`Compartilhar ${faixa.title}`}
            caminho={`/faixa/${faixa.id}?de=radio`}
            texto={`Tocando agora na radioOn: ${faixa.title} — ${faixa.artistName}`}
            cartao={cartaoDaFaixa(faixa)}
            arquivo={`radioon-${faixa.id}.jpg`}
          />
        </div>
      </div>
      <div key={faixa.id} className="ds-subir flex items-stretch gap-4">
        <div data-medida="capa" className="relative size-[140px] shrink-0">
          <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-[140px] !rounded-2xl shadow-[0_12px_24px_-12px_rgba(0,0,0,0.7)]" />
        </div>
        {/* Título e artista ao lado da capa, alinhados à base dela (aprovado na #436). */}
        <div className="flex min-w-0 flex-1 flex-col justify-end">
          <p className="flex items-start gap-2 text-xl font-bold leading-tight">
            <span data-testid="titulo-no-ar" className="line-clamp-3 min-w-0 break-words">
              {faixa.title}
            </span>
            {/* Sempre no fluxo (invisível parado): o título não quebra de linha diferente ao dar play. */}
            <Equalizador className={`mt-1 shrink-0 ${tocando ? "" : "invisible"}`} />
          </p>
          <p className="mt-1 line-clamp-2 break-words text-[15px] leading-5 text-white/70">
            {faixa.artistName}
            {atual?.curatorName ? ` · curadoria de ${atual.curatorName}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <Progresso ativo={tocandoAlgo} />
        <Tempos ativo={tocandoAlgo} total={faixa.durationSec} />
      </div>
      {/* Controles na própria linha (#455): ⏮ ▶ ⏭ com o play de 56 px no centro. */}
      <div className="flex items-center justify-center gap-6">
        <button type="button" data-testid="anterior" onClick={p.anterior} disabled={!tocandoAlgo} aria-label="Faixa anterior" className="foco-claro flex size-11 items-center justify-center rounded-full text-white/90 hover:bg-white/10 disabled:opacity-40">
          <SkipBack weight="fill" className="size-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-testid="play"
          data-destaque={destaque || undefined}
          onClick={play}
          disabled={p.estado === "carregando"}
          aria-label={tocando ? `Pausar ${faixa.title}` : `Tocar ${faixa.title}`}
          className={`foco-claro flex size-14 items-center justify-center rounded-full bg-brand text-night-900 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.6)] transition-transform duration-150 active:scale-95 disabled:opacity-70 motion-reduce:transition-none ${destaque ? "ring-4 ring-white/80" : ""}`}
        >
          {tocando ? <Pause weight="fill" className="size-6" aria-hidden="true" /> : <Play weight="fill" className="size-6 translate-x-px" aria-hidden="true" />}
        </button>
        <button type="button" data-testid="proxima" onClick={p.proxima} disabled={!tocandoAlgo} aria-label="Próxima faixa" className="foco-claro flex size-11 items-center justify-center rounded-full text-white/90 hover:bg-white/10 disabled:opacity-40">
          <SkipForward weight="fill" className="size-6" aria-hidden="true" />
        </button>
      </div>
      {faixa.note && (
        <p className="text-pretty rounded-xl bg-night-900/50 px-3 py-2 text-sm text-white/90">
          <span className="font-semibold text-brand">{faixa.playlister ?? "Playlister"}: </span>
          {faixa.note}
        </p>
      )}
      {(aSeguir.length > 0 || tocandoAlgo) && (
        <div aria-label="A seguir" role="group" className="flex flex-col gap-2">
          <div className="-my-1 flex min-h-11 items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-white/90">A seguir</h2>
            {tocandoAlgo && (
              <button type="button" onClick={() => setFilaAberta(true)} onPointerDown={filaCompleta.carregar} onFocus={filaCompleta.carregar} className="-mr-1 flex min-h-11 items-center px-1 text-sm font-semibold text-brand underline-offset-2 hover:underline">
                Ver fila
              </button>
            )}
          </div>
          <ul className="flex flex-col gap-3">
            {aSeguir.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => (tocandoAlgo ? p.tocar(f) : p.tocar(f, filaDeToque, continuo))}
                  aria-label={`Pular para ${f.title}, ${f.artistName}, ${formatDuracao(f.durationSec)}`}
                  className="-mx-1 flex w-[calc(100%+0.5rem)] items-center gap-3 rounded-xl px-1 text-left hover:bg-white/10"
                >
                  <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words text-sm font-semibold leading-5">{f.title}</span>{" "}
                    <span className="block truncate text-[13px] leading-5 text-white/70">{f.artistName}</span>
                  </span>{" "}
                  <span className="shrink-0 text-xs tabular-nums text-white/60">{formatDuracao(f.durationSec)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {proximo && (
        <p className="truncate text-xs text-white/70">
          Próximo programa: {proximo.title} · {hora(proximo.startHour)}
        </p>
      )}
      {tocandoAlgo && modFila && <modFila.PainelFila aberto={filaAberta} aoFechar={() => setFilaAberta(false)} />}
    </section>
  );
}
