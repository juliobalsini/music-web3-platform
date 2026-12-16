"use client";

import { ArrowLeftIcon as ArrowLeft, CheckIcon as Check, PauseIcon as Pause, PlayIcon as Play, MagnifyingGlassIcon as Search, XIcon as X } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Capa } from "@/components/capa";
import { camadaAudio } from "@/lib/player/camada-audio";
import type { FaixaDoEditor } from "@/lib/stories/editor";
import { TAMANHOS_CARTAO, type TamanhoCartao } from "@/lib/stories/figurinhas";
import { CLIP_SEGUNDOS, inicioDoTrecho } from "@/lib/stories/rules";
import { formatDuracao } from "@/lib/radio/rules";

const BARRAS = 64;

/** Alturas determinísticas por faixa (guia visual, como a onda do player cheio; não é o áudio real). */
function alturas(id: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return Array.from({ length: BARRAS }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177) + i;
    const v = ((h >>> 0) % 1000) / 1000;
    return 0.25 + 0.75 * Math.abs(Math.sin(i / 5 + v * 2)) * (0.5 + v / 2);
  });
}

/** Prévia em laço: só a janela de 15 s toca (fora do componente: o áudio é um objeto do navegador, não estado). */
function prepararPrevia(el: HTMLAudioElement, url: string, inicio: { readonly current: number }) {
  el.src = url;
  el.ontimeupdate = () => {
    if (el.currentTime >= inicio.current + CLIP_SEGUNDOS || el.currentTime < inicio.current - 1) el.currentTime = inicio.current;
  };
}

function tocarDe(el: HTMLAudioElement, s: number) {
  el.currentTime = s;
  return el.play();
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const botao =
  "foco-claro flex size-11 items-center justify-center rounded-full bg-night-900/45 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-night-900/65";

/**
 * Escolher a faixa e o trecho de 15 s (deslizando sobre a onda), com prévia de áudio. Painel sobre o palco, no tema escuro.
 */
export function SeletorMusica({
  faixas,
  inicial,
  escolher,
  fechar,
}: {
  faixas: readonly FaixaDoEditor[];
  inicial: { faixa: FaixaDoEditor; inicio: number; tamanho: TamanhoCartao } | null;
  escolher: (faixa: FaixaDoEditor, inicio: number, tamanho: TamanhoCartao) => void;
  fechar: () => void;
}) {
  const [faixa, setFaixa] = useState<FaixaDoEditor | null>(inicial?.faixa ?? null);
  const [inicio, setInicio] = useState(inicial?.inicio ?? 0);
  const [tamanho, setTamanho] = useState<TamanhoCartao>(inicial?.tamanho ?? "medio");
  const [busca, setBusca] = useState("");
  const lista = useMemo(() => {
    const q = busca.trim().toLocaleLowerCase("pt-BR");
    return q ? faixas.filter((f) => `${f.title} ${f.artistName}`.toLocaleLowerCase("pt-BR").includes(q)) : faixas;
  }, [faixas, busca]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={faixa ? "Escolher o trecho" : "Escolher a música"}
      className="absolute inset-0 z-10 flex flex-col bg-night-900"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") fechar();
      }}
    >
      <div className="flex items-center gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        {faixa ? (
          <button type="button" onClick={() => setFaixa(null)} aria-label="Voltar à lista de músicas" className={botao}>
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" onClick={fechar} aria-label="Fechar" className={botao}>
            <X className="size-6" aria-hidden="true" />
          </button>
        )}
        <h2 className="flex-1 text-lg font-bold">{faixa ? "Trecho de 15 s" : "Música"}</h2>
      </div>
      {faixa ? (
        <Trecho
          key={faixa.id}
          faixa={faixa}
          inicio={inicio}
          mudar={setInicio}
          tamanho={tamanho}
          mudarTamanho={setTamanho}
          usar={() => escolher(faixa, inicioDoTrecho(inicio, faixa.durationSec), tamanho)}
        />
      ) : (
        <>
          <label className="mx-3 mb-2 flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 focus-within:outline-2 focus-within:outline-white/50">
            <Search className="size-5 shrink-0 text-white/70" aria-hidden="true" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar faixa ou artista"
              aria-label="Buscar faixa ou artista"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 placeholder:text-white/60 focus:outline-none"
            />
          </label>
          <ul className="flex-1 overflow-y-auto overscroll-contain px-2 pb-[calc(env(safe-area-inset-bottom)+1rem)]" aria-label="Músicas">
            {lista.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => {
                    setFaixa(f);
                    setInicio(f.id === inicial?.faixa.id ? inicial.inicio : 0);
                  }}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-white/10"
                >
                  <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{f.title}</span>{" "}
                    <span className="block truncate text-sm text-white/75">{f.artistName}</span>
                  </span>
                  {f.durationSec ? <span className="text-xs tabular-nums text-white/75">{formatDuracao(f.durationSec)}</span> : null}
                </button>
              </li>
            ))}
            {lista.length === 0 && <li className="px-3 py-6 text-center text-white/75">Nenhuma faixa encontrada.</li>}
          </ul>
        </>
      )}
    </div>
  );
}

/** Onda com a janela de 15 s: deslizar move o trecho; a prévia toca só a janela, em laço. */
function Trecho({
  faixa,
  inicio,
  mudar,
  tamanho,
  mudarTamanho,
  usar,
}: {
  faixa: FaixaDoEditor;
  inicio: number;
  mudar: (s: number) => void;
  tamanho: TamanhoCartao;
  mudarTamanho: (t: TamanhoCartao) => void;
  usar: () => void;
}) {
  const duracao = Math.max(faixa.durationSec ?? 0, CLIP_SEGUNDOS);
  const maxInicio = Math.max(0, duracao - CLIP_SEGUNDOS);
  const barras = useMemo(() => alturas(faixa.id), [faixa.id]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [tocando, setTocando] = useState(false);
  const [erro, setErro] = useState(false);
  const arraste = useRef<{ x: number; inicio: number; largura: number } | null>(null);
  const inicioRef = useRef(inicio);
  useEffect(() => {
    inicioRef.current = inicio;
  }, [inicio]);

  // Camada única de áudio (#404): a prévia pausa o Player On e o devolve ao fechar a gaveta.
  const liberar = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      liberar.current?.();
      liberar.current = null;
      audio.current = null;
    },
    [],
  );

  async function alternar() {
    let el = audio.current;
    if (!el) {
      el = audio.current = new Audio();
      liberar.current = camadaAudio.registrarPrevia(el);
    }
    if (tocando) {
      el.pause();
      setTocando(false);
      return;
    }
    try {
      if (!el.src) {
        const r = await fetch(`/api/tracks/${faixa.id}/play`);
        if (!r.ok) throw new Error("play");
        prepararPrevia(el, ((await r.json()) as { url: string }).url, inicioRef);
      }
      await tocarDe(el, inicioRef.current);
      setErro(false);
      setTocando(true);
    } catch {
      setErro(true);
      setTocando(false);
    }
  }

  function aplicar(s: number) {
    const v = Math.round(Math.min(maxInicio, Math.max(0, s)));
    mudar(v);
    if (audio.current && tocando) void tocarDe(audio.current, v);
  }

  const ini = Math.min(inicio, maxInicio);
  const esq = (ini / duracao) * 100;
  const larg = (CLIP_SEGUNDOS / duracao) * 100;

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      <div className="flex items-center gap-3">
        <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-16" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{faixa.title}</p>
          <p className="truncate text-sm text-white/75">{faixa.artistName}</p>
        </div>
        <button
          type="button"
          onClick={alternar}
          aria-label={tocando ? "Pausar prévia" : "Ouvir o trecho"}
          className="foco-claro flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-night-900"
        >
          {tocando ? <Pause weight="fill" className="size-5 text-night-900" aria-hidden="true" /> : <Play weight="fill" className="size-5 text-night-900" aria-hidden="true" />}
        </button>
      </div>
      {erro && <p className="text-sm text-white/85">A prévia não tocou agora. O trecho escolhido vale do mesmo jeito.</p>}

      <div className="mt-auto flex flex-col gap-2">
        <p className="text-center text-sm font-semibold tabular-nums text-white/85" aria-hidden="true">
          {mmss(ini)} – {mmss(ini + CLIP_SEGUNDOS)}
        </p>
        <div
          data-testid="onda-trecho"
          className="relative h-20 touch-none select-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            arraste.current = { x: e.clientX, inicio: ini, largura: e.currentTarget.clientWidth };
          }}
          onPointerMove={(e) => {
            const a = arraste.current;
            if (a) aplicar(a.inicio + ((e.clientX - a.x) / a.largura) * duracao);
          }}
          onPointerUp={() => (arraste.current = null)}
          onPointerCancel={() => (arraste.current = null)}
        >
          <div aria-hidden="true" className="flex h-full items-center gap-[2px]">
            {barras.map((h, i) => {
              const dentro = (i + 0.5) / BARRAS >= ini / duracao && (i + 0.5) / BARRAS <= (ini + CLIP_SEGUNDOS) / duracao;
              return <span key={i} style={{ height: `${h * 100}%` }} className={`flex-1 rounded-full ${dentro ? "bg-brand" : "bg-white/30"}`} />;
            })}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 rounded-xl border-2 border-white"
            style={{ left: `${esq}%`, width: `${Math.min(100, larg)}%` }}
          />
          <input
            type="range"
            min={0}
            max={maxInicio}
            step={1}
            value={ini}
            onChange={(e) => aplicar(Number(e.target.value))}
            aria-label="Início do trecho"
            aria-valuetext={`de ${mmss(ini)} a ${mmss(ini + CLIP_SEGUNDOS)}`}
            className="pointer-events-none absolute inset-0 size-full opacity-0"
          />
        </div>
        <p className="text-center text-xs text-white/70">Deslize sobre a onda para escolher</p>
      </div>
      {/* #387: o cartão da música no story tem 3 tamanhos (capa, título e mini onda). */}
      <div role="radiogroup" aria-label="Tamanho do cartão" className="flex justify-center gap-2">
        {TAMANHOS_CARTAO.map((t) => {
          const ativo = t.id === tamanho;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => mudarTamanho(t.id)}
              className={`foco-claro min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 ${
                ativo ? "border-white bg-white text-night-900" : "border-white/45 text-white hover:bg-white/10"
              }`}
            >
              {t.nome}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={usar} className="foco-claro inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 font-bold text-sobre-destaque">
        <Check className="size-5" aria-hidden="true" /> Usar este trecho
      </button>
    </div>
  );
}
