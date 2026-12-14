"use client";

import { dbParaLinear, ganhoDb } from "../audio/transcode.ts";
import { gravarPreferencias, lerPreferencias } from "../preferencias/cliente.ts";
import { ajusteAtivo, BANDAS, ehPlano, FREQS_EQ, montarGrafo, PLANO } from "./eq.ts";

/** "Normalizar volume": ligado por padrão (preferência do aparelho; sincroniza com a conta). */
export function definirNormalizar(v: boolean) {
  gravarPreferencias({ normalizar: v });
}

/** Constante de tempo das rampas (s): ajustes sem estalos. */
const RAMPA = 0.06;

type Grafo = {
  ctx: AudioContext;
  bandas: BiquadFilterNode[];
  pre: GainNode;
  ganho: GainNode;
  noite: DynamicsCompressorNode;
  analisador: AnalyserNode;
};

/** Motor do equalizador ao vivo (#232) visto pelo painel: espectro, comparar e se o EQ vale nesta faixa. */
export type MotorEq = {
  /** A faixa atual vem do proxy (CORS) e o navegador tem Web Audio. */
  disponivel(): boolean;
  /** Monta o grafo se preciso (só com `disponivel()`) e devolve o analisador do espectro. */
  analisador(): AnalyserNode | null;
  /** Comparar: liga/desliga o EQ na hora, sem mudar o ajuste. */
  comparar(desligado: boolean): void;
  comparando(): boolean;
};

let motor: MotorEq | null = null;
/** O motor do player (um por aba). */
export const motorEq = () => motor;

/**
 * Ganho no player, nunca no arquivo. Web Audio só com origem que responde CORS (o Worker): com `crossOrigin` numa
 * origem sem CORS o navegador recusaria a faixa. Sem Web Audio, só atenuação (ganho < 1) via `volume`.
 * O grafo só existe com EQ ativo ou painel do EQ aberto; EQ plano usa só `volume` (sem processamento, sem estalos;
 * com a tela apagada o som não depende do AudioContext, #385). Grafo: fonte → 10 bandas (prateleira, 8 picos, prateleira) → pré → ganho → compressão leve (Noite) → limitador →
 * analisador → saída. O limitador impede clipping nos reforços.
 */
export function criarGanho(el: HTMLAudioElement, aoSuspender?: (estado: string) => void) {
  let g: Grafo | null = null;
  let proxy = false;
  let desligado = false;
  let lufsAtual: number | null | undefined = null;

  const rampa = (p: AudioParam, v: number) => {
    if (!g) return;
    p.cancelScheduledValues(g.ctx.currentTime);
    p.setTargetAtTime(v, g.ctx.currentTime, RAMPA);
  };

  const montar = (): Grafo | null => {
    if (g) return g;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC({ latencyHint: "playback" });
    // Tela apagada (#385): o Android pode suspender/interromper o contexto e calar o <audio> roteado por ele. Enquanto
    // a faixa toca, retoma na hora e de novo quando a aba volta a ficar visível.
    const retomar = () => {
      if (ctx.state !== "running" && !el.paused) void ctx.resume().catch(() => {});
    };
    ctx.addEventListener("statechange", () => {
      if (ctx.state !== "running" && !el.paused) aoSuspender?.(ctx.state);
      retomar();
    });
    document.addEventListener("visibilitychange", retomar);
    el.addEventListener("play", retomar);
    const fonte = ctx.createMediaElementSource(el);
    const bandas = FREQS_EQ.map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? "lowshelf" : i === BANDAS - 1 ? "highshelf" : "peaking";
      b.frequency.value = f;
      b.Q.value = 1.4;
      return b;
    });
    const pre = ctx.createGain();
    const ganho = ctx.createGain();
    const noite = ctx.createDynamicsCompressor();
    noite.threshold.value = 0;
    noite.ratio.value = 1;
    noite.knee.value = 10;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -1.5;
    lim.knee.value = 2;
    lim.ratio.value = 20;
    lim.attack.value = 0.01;
    lim.release.value = 0.25;
    const analisador = ctx.createAnalyser();
    analisador.fftSize = 2048;
    analisador.smoothingTimeConstant = 0.8;
    let no: AudioNode = fonte;
    for (const b of bandas) no = no.connect(b);
    no.connect(pre).connect(ganho).connect(noite).connect(lim).connect(analisador).connect(ctx.destination);
    g = { ctx, bandas, pre, ganho, noite, analisador };
    return g;
  };

  const aplicar = (lufs: number | null | undefined, ehProxy: boolean) => {
    lufsAtual = lufs;
    proxy = ehProxy;
    const prefs = lerPreferencias();
    const lin = dbParaLinear(prefs.normalizar ? ganhoDb(lufs) : 0);
    const eq = desligado ? { ...PLANO, compressao: false } : ajusteAtivo(prefs.eq, prefs.eqManual);
    if (ehProxy && montarGrafo({ existe: !!g, lin, plano: ehPlano(eq) })) {
      const grafo = montar();
      if (grafo) {
        void grafo.ctx.resume();
        grafo.bandas.forEach((b, i) => rampa(b.gain, eq.ganhos[i] ?? 0));
        rampa(grafo.pre.gain, dbParaLinear(eq.pre));
        rampa(grafo.ganho.gain, lin);
        rampa(grafo.noite.threshold, eq.compressao ? -24 : 0);
        rampa(grafo.noite.ratio, eq.compressao ? 3 : 1);
        el.volume = 1;
        return;
      }
    }
    // Origem sem CORS (ou sem Web Audio): só atenuar, sem equalizador. Se o grafo já existe, fica neutro.
    if (g) {
      g.bandas.forEach((b) => rampa(b.gain, 0));
      rampa(g.pre.gain, 1);
      rampa(g.ganho.gain, 1);
      rampa(g.noite.ratio, 1);
    }
    el.volume = Math.min(1, lin);
  };

  motor = {
    disponivel: () => proxy && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext),
    analisador() {
      if (!motor?.disponivel()) return null;
      const grafo = montar();
      if (!grafo) return null;
      void grafo.ctx.resume();
      aplicar(lufsAtual, proxy);
      return grafo.analisador;
    },
    comparar(v) {
      desligado = v;
      aplicar(lufsAtual, proxy);
    },
    comparando: () => desligado,
  };

  return {
    /** Estado do AudioContext para o registro de pausas (#385): sem grafo, o som não passa por ele. */
    estado: (): string => g?.ctx.state ?? "sem-grafo",
    /** Chamar antes de definir `src`: prepara CORS quando a origem é o proxy. */
    preparar(url: string, ehProxy: boolean) {
      if (ehProxy) el.crossOrigin = "anonymous";
      else if (!g) el.removeAttribute("crossorigin");
      return url;
    },
    aplicar,
  };
}
