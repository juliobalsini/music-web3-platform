"use client";
/* eslint-disable @next/next/no-img-element -- prévia do cartão é um SVG local (data URL), sem otimizador. */

import { CheckIcon as Check } from "@phosphor-icons/react";
import { type Icon as LucideIcon } from "@phosphor-icons/react";
import { useMemo } from "react";

import { CapaArte } from "@/components/capa";
import { cartaoSvg } from "@/lib/compartilhar/cartao";
import { capaSvgInterno } from "@/lib/radio/capa-svg";

/**
 * Peças do envio em etapas (#386): barra de etapas, onda do arquivo, chips de escolha única e prévias ao vivo
 * (linha da Rádio e cartão player). Cores só por tokens `--ds-*`.
 */

export const ETAPAS_ENVIO = ["Áudio", "Capa", "Detalhes", "Direitos"] as const;

/** Barra de etapas: 4 segmentos com o nome embaixo; a etapa atual leva `aria-current="step"`. */
export function BarraEtapas({ atual, etapas = ETAPAS_ENVIO }: { atual: number; etapas?: readonly string[] }) {
  return (
    <nav aria-label="Etapas do envio">
      <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${etapas.length}, minmax(0, 1fr))` }}>
        {etapas.map((nome, i) => {
          const feita = i < atual;
          const agora = i === atual;
          return (
            <li key={nome} aria-current={agora ? "step" : undefined} className="flex flex-col gap-1.5">
              <span aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-[var(--ds-surface-2)]">
                <span
                  className="block h-full origin-left rounded-full bg-[var(--ds-destaque)] transition-transform duration-[var(--ds-mov)] ease-[var(--ds-ease)]"
                  style={{ transform: `scaleX(${feita || agora ? 1 : 0})` }}
                />
              </span>
              <span className={`flex items-center gap-1 text-xs font-semibold ${agora ? "text-[var(--ds-texto)]" : "text-[var(--ds-texto-2)]"}`}>
                {feita && <Check className="size-3.5 text-[var(--ds-destaque)]" aria-hidden="true" />}
                {nome}
                {feita && <span className="sr-only">(feita)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Alturas da onda (0–1) desenhadas de uma semente: plano B quando o navegador não decodifica o arquivo (o normal é a onda real, Web Audio). */
export function alturasDaOnda(semente: string, barras = 64): number[] {
  let h = 2166136261;
  for (let i = 0; i < semente.length; i++) h = Math.imul(h ^ semente.charCodeAt(i), 16777619);
  return Array.from({ length: barras }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177) + i;
    const v = ((h >>> 0) % 1000) / 1000;
    const envelope = Math.sin((Math.PI * (i + 1)) / (barras + 1)) ** 0.6;
    return Math.max(0.12, envelope * (0.35 + 0.65 * v));
  });
}

/** Onda do arquivo escolhido: barras simétricas; `progresso` (0–1) pinta o trecho já ouvido na prévia. */
export function OndaArquivo({ alturas, progresso = 0, className = "h-16" }: { alturas: number[]; progresso?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-[2px] ${className}`}>
      {alturas.map((a, i) => (
        <span
          key={i}
          style={{ height: `${a * 100}%` }}
          className={`min-w-[2px] flex-1 rounded-full ${i / alturas.length < progresso ? "bg-[var(--ds-destaque)]" : "bg-tinta/30"}`}
        />
      ))}
    </div>
  );
}

export type OpcaoChip<T extends string> = { id: T; label: string; Icone?: LucideIcon };

/** Chips de escolha única (rádios nativos: setas do teclado e leitor de tela). Tocar no escolhido desmarca. */
export function GrupoChips<T extends string>({
  legenda,
  nome,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  nome: string;
  opcoes: readonly OpcaoChip<T>[];
  valor: T | null;
  aoMudar: (v: T | null) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-lg font-bold">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map(({ id, label, Icone }) => (
          <label key={id} className="relative cursor-pointer">
            <input
              type="radio"
              name={nome}
              value={id}
              checked={valor === id}
              onChange={() => aoMudar(id)}
              onClick={() => valor === id && aoMudar(null)}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--ds-borda)] px-4 text-sm font-semibold text-[var(--ds-texto)] transition-colors duration-[var(--ds-mov-rapido)] hover:bg-[var(--ds-surface)] peer-checked:border-transparent peer-checked:bg-[var(--ds-destaque)] peer-checked:text-[var(--ds-sobre-destaque)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ds-destaque)]">
              {valor === id ? <Check className="size-4" aria-hidden="true" /> : Icone && <Icone className="size-4 text-[var(--ds-texto-2)]" aria-hidden="true" />}
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Prévia ao vivo: a faixa como aparece numa lista da Rádio (capa 48 px, título, artista, duração). */
export function PreviaNaRadio({ titulo, artista, duracao, capa }: { titulo: string; artista: string; duracao: number | null; capa?: string | null }) {
  const nome = titulo.trim() || "Sem título";
  return (
    <div className="flex items-center gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-2 pr-3">
      {capa ? <img src={capa} alt="" className="size-12 shrink-0 rounded-md object-cover" /> : <CapaArte title={nome} className="size-12" />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{nome}</p>
        <p className="truncate text-sm text-[var(--ds-texto-2)]">{artista}</p>
      </div>
      <span className="text-sm tabular-nums text-[var(--ds-texto-2)]">{duracao ? mmss(duracao) : "--:--"}</span>
    </div>
  );
}

/** Arte gerada do título como data URL (o cartão real usa a mesma arte quando não há capa; #385). */
export function arteComoDataUrl(titulo: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${capaSvgInterno(titulo, "p")}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Prévia ao vivo do cartão player (o mesmo SVG do compartilhamento, desenhado no aparelho). */
export function PreviaCartao({ titulo, artista, capa }: { titulo: string; artista: string; capa?: string | null }) {
  const nome = titulo.trim() || "Sem título";
  const src = useMemo(() => {
    const svg = cartaoSvg({ tipo: "faixa", titulo: nome, artista, capa: capa ?? arteComoDataUrl(nome) });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [nome, artista, capa]);
  return (
    <img
      src={src}
      alt={`Cartão de compartilhamento: ${nome}, ${artista}`}
      width={1200}
      height={630}
      className="aspect-[1200/630] h-auto w-full rounded-[var(--ds-raio)] shadow-[0_12px_24px_-12px_rgb(0_0_0/0.6)]"
    />
  );
}
