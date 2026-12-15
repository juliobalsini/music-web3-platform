"use client";

import { CheckIcon as Check, FloppyDiskIcon as Save } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState } from "react";

import { salvarPreferencias } from "@/app/ajustes/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { usePlayer } from "@/components/player-provider";
import { campo, Mensagem } from "@/components/ui";
import {
  ajusteAtivo,
  curvaEq,
  FREQS_EQ,
  MAX_DB,
  MAX_NOME_EQ,
  MAX_SALVOS,
  MIN_DB,
  NOME_PREDEFINICAO,
  PREDEFINICOES,
  rotuloFreq,
  salvarPersonalizado,
  textoDb,
  type AjusteEq,
  type ModoEq,
} from "@/lib/player/eq";
import { motorEq } from "@/lib/player/ganho";
import { fecharEq, usePainelEq } from "@/lib/player/painel-eq";
import { gravarPreferencias, usePreferencias } from "@/lib/preferencias/cliente";
import type { Preferencias } from "@/lib/preferencias/rules";

const LARGURA = 320;
const ALTURA = 120;
const y = (db: number) => ALTURA / 2 - (db / MAX_DB) * (ALTURA / 2 - 6);

/** Curva (SVG) sobre o espectro do áudio (canvas, AnalyserNode). Parado com reduzir movimento. */
function Visor({ ajuste, ativo }: { ajuste: AjusteEq; ativo: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = tela.current;
    const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.movimento === "reduzido";
    if (!c || !ativo || reduzir) return;
    const ctx = c.getContext("2d");
    const an = motorEq()?.analisador();
    if (!ctx || !an) return;
    const cor = getComputedStyle(document.documentElement).getPropertyValue("--ds-destaque").trim() || "#e89a3c";
    const dados = new Uint8Array(an.frequencyBinCount);
    const nyq = an.context.sampleRate / 2;
    let quadro = 0;
    const desenhar = () => {
      an.getByteFrequencyData(dados);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = cor;
      const colunas = 48;
      for (let i = 0; i < colunas; i++) {
        // Escala log de 20 Hz a 20 kHz.
        const f = 20 * Math.pow(1000, i / colunas);
        const v = dados[Math.min(dados.length - 1, Math.round((f / nyq) * dados.length))] / 255;
        const h = v * c.height;
        ctx.globalAlpha = 0.18 + v * 0.22;
        ctx.fillRect((i * c.width) / colunas + 1, c.height - h, c.width / colunas - 2, h);
      }
      quadro = requestAnimationFrame(desenhar);
    };
    quadro = requestAnimationFrame(desenhar);
    return () => cancelAnimationFrame(quadro);
  }, [ativo]);

  const pontos = curvaEq(ajuste, 48);
  const d = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${((i / (pontos.length - 1)) * LARGURA).toFixed(1)},${y(Math.max(MIN_DB, Math.min(MAX_DB, p.db))).toFixed(1)}`).join(" ");
  return (
    <div aria-hidden="true" className="relative overflow-hidden rounded-[var(--ds-raio)] bg-[var(--ds-surface)]">
      <canvas ref={tela} width={LARGURA} height={ALTURA} className="absolute inset-0 size-full" />
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="relative block h-28 w-full" preserveAspectRatio="none">
        <line x1="0" x2={LARGURA} y1={y(0)} y2={y(0)} stroke="var(--ds-borda)" strokeDasharray="4 4" />
        <path d={d} fill="none" stroke="var(--ds-destaque)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="transition-[d] duration-[var(--ds-mov)]" />
      </svg>
    </div>
  );
}

/** Controle vertical (estilo Winamp): range nativo (setas, leitor de tela), valor em dB por extenso. */
function Banda({ rotulo, nome, valor, aoMudar, testId }: { rotulo: string; nome: string; valor: number; aoMudar: (v: number) => void; testId: string }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span aria-hidden="true" className="text-[0.6875rem] font-semibold tabular-nums text-[var(--ds-texto-2)]">{textoDb(valor).replace(" dB", "")}</span>
      <input
        type="range"
        min={MIN_DB}
        max={MAX_DB}
        step={0.5}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        aria-label={nome}
        aria-valuetext={textoDb(valor)}
        data-testid={testId}
        className="h-36 w-6 cursor-pointer accent-[var(--ds-destaque)] [direction:rtl] [writing-mode:vertical-lr]"
      />
      <span className="text-[0.6875rem] font-semibold tabular-nums">{rotulo}</span>
    </label>
  );
}

/**
 * Equalizador ao vivo (#232): 10 bandas + pré, curva e espectro, Comparar, predefinições e até 3 personalizados.
 * Abre por cima do player (a música segue). Ajustes valem no aparelho na hora e vão para a conta com uma pausa.
 */
export function PainelEq() {
  const { aberto, amostra } = usePainelEq();
  const { atual, estado, tocar, alternar } = usePlayer();
  const prefs = usePreferencias();
  const [comparando, setComparando] = useState(false);
  const [nome, setNome] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idNome = useId();
  const ajuste = ajusteAtivo(prefs.eq, prefs.eqManual);

  // Ao abrir sem nada tocando: retoma a faixa ou toca um trecho da amostra para ouvir os ajustes.
  const abriu = useRef(false);
  useEffect(() => {
    if (!aberto) {
      abriu.current = false;
      return;
    }
    if (abriu.current) return;
    abriu.current = true;
    if (estado === "tocando" || estado === "carregando") return;
    if (atual) alternar();
    else if (amostra) tocar(amostra, [amostra], false, Math.min(30, Math.floor((amostra.durationSec ?? 0) / 3)));
  }, [aberto, estado, atual, amostra, alternar, tocar]);

  function fechar() {
    if (comparando) motorEq()?.comparar(false);
    setComparando(false);
    setAviso(null);
    fecharEq();
  }

  function gravar(parcial: Partial<Preferencias>) {
    gravarPreferencias(parcial);
    if (espera.current) clearTimeout(espera.current);
    // Conta: uma gravação depois que a pessoa para de mexer (visitante: só o aparelho; o servidor recusa sem conta).
    espera.current = setTimeout(() => void salvarPreferencias(parcial).catch(() => null), 800);
  }

  function mudarBanda(i: number, v: number) {
    gravar({ eq: "manual", eqManual: { pre: ajuste.pre, ganhos: ajuste.ganhos.map((g, k) => (k === i ? v : g)) } });
  }

  function escolher(m: ModoEq) {
    gravar({ eq: m });
  }

  function comparar() {
    const v = !comparando;
    motorEq()?.comparar(v);
    setComparando(v);
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    const lista = salvarPersonalizado(prefs.eqSalvos, nome, ajuste);
    if (!lista) {
      setAviso(nome.trim() ? `Até ${MAX_SALVOS} personalizados. Use o nome de um deles para substituir.` : "Dê um nome ao ajuste.");
      return;
    }
    gravar({ eqSalvos: lista, eq: "manual", eqManual: { pre: ajuste.pre, ganhos: ajuste.ganhos } });
    setAviso(`“${nome.trim()}” salvo.`);
    setNome("");
  }

  const disponivel = !!atual && !!motorEq()?.disponivel();
  const chip = (marcado: boolean) =>
    `flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors duration-[var(--ds-mov-rapido)] ${
      marcado ? "border-transparent bg-[var(--ds-destaque)] text-sobre-destaque" : "border-[var(--ds-borda)] text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
    }`;

  return (
    <PainelInferior aberto={aberto} aoFechar={fechar} titulo="Equalizador">
      <div data-testid="painel-eq" className="flex flex-col gap-4">
        {atual && !disponivel && estado !== "carregando" && (
          <Mensagem>Esta faixa toca sem equalizador: o navegador não liberou o áudio dela.</Mensagem>
        )}
        <Visor ajuste={comparando ? { pre: 0, ganhos: ajuste.ganhos.map(() => 0) } : ajuste} ativo={aberto && disponivel} />

        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[var(--ds-texto-2)]" aria-live="polite">{comparando ? "EQ desligado: ouça o original" : "EQ ligado"}</p>
          <button type="button" onClick={comparar} aria-pressed={comparando} data-testid="eq-comparar" className={chip(comparando)}>
            Comparar
          </button>
        </div>

        <fieldset className="min-w-0">
          <legend className="sr-only">Predefinições</legend>
          <div className="trilho relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
            {PREDEFINICOES.map((p) => (
              <label key={p} className="relative shrink-0 cursor-pointer">
                <input type="radio" name="eq-predef" className="peer sr-only" checked={prefs.eq === p} onChange={() => escolher(p)} data-testid={`eq-${p}`} />
                <span className={`${chip(prefs.eq === p)} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ds-texto)]`}>
                  {prefs.eq === p && <Check weight="bold" className="size-4" aria-hidden="true" />}
                  {NOME_PREDEFINICAO[p]}
                </span>
              </label>
            ))}
            {prefs.eqSalvos.map((s) => (
              <button
                key={s.nome}
                type="button"
                onClick={() => gravar({ eq: "manual", eqManual: { pre: s.pre, ganhos: s.ganhos } })}
                className={`${chip(false)} shrink-0`}
                data-testid="eq-salvo"
              >
                {s.nome}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex min-w-0 items-end gap-0.5 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-2 py-3">
          <legend className="sr-only">Bandas do equalizador</legend>
          <Banda rotulo="Pré" nome="Pré-amplificação" valor={ajuste.pre} aoMudar={(v) => gravar({ eq: "manual", eqManual: { pre: v, ganhos: ajuste.ganhos } })} testId="eq-pre" />
          <span aria-hidden="true" className="mx-0.5 h-36 w-px self-center bg-[var(--ds-borda)]" />
          {FREQS_EQ.map((f, i) => (
            <Banda key={f} rotulo={rotuloFreq(f)} nome={`${f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}`} valor={ajuste.ganhos[i]} aoMudar={(v) => mudarBanda(i, v)} testId={`eq-banda-${f}`} />
          ))}
        </fieldset>

        <form onSubmit={salvar} className="flex items-end gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor={idNome} className="text-sm font-semibold">Salvar como</label>
            <input
              id={idNome}
              name="nome-eq"
              value={nome}
              onChange={(e) => setNome(e.target.value.slice(0, MAX_NOME_EQ))}
              maxLength={MAX_NOME_EQ}
              autoComplete="off"
              placeholder="Ex.: Carro…"
              className={campo}
            />
          </div>
          <button type="submit" className="flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-[var(--ds-surface-2)] px-4 font-semibold" data-testid="eq-salvar">
            <Save className="size-4" aria-hidden="true" /> Salvar
          </button>
        </form>
        {aviso && <p role="status" className="text-sm text-[var(--ds-texto-2)]">{aviso}</p>}
      </div>
    </PainelInferior>
  );
}
