"use client";
/* eslint-disable @next/next/no-img-element -- prévia do cartão é um SVG local (data URL), sem otimizador. */

import { CheckIcon as Check } from "@phosphor-icons/react";
import { type Icon as LucideIcon } from "@phosphor-icons/react";

import { CapaArte } from "@/components/capa";

/**
 * Peças do envio em revelação progressiva (#421, substitui as 4 etapas da #386): onda do arquivo, chips de escolha
 * única, cartão da faixa se montando e linha-resumo das seções concluídas. Cores só por tokens `--ds-*`.
 */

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

/**
 * Cartão da faixa se montando ao vivo no topo do envio (#421): onda → capa → título → gênero. Cada peça entra quando
 * existe (≤ 250 ms, sem animação com "reduzir movimento"); é a prévia final de como a faixa aparece na Rádio.
 */
export function CartaoMontagem({
  titulo,
  artista,
  detalhe,
  capa,
  alturas,
  duracao,
}: {
  titulo: string;
  artista: string;
  detalhe: string | null;
  capa: string | null;
  alturas: number[] | null;
  duracao: number | null;
}) {
  const nome = titulo.trim();
  return (
    <section aria-label="Prévia da faixa" data-testid="cartao-montagem" className="ds-entrar flex items-center gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-2 pr-3">
      {capa ? (
        <img key="foto" src={capa} alt="" className="ds-entrar size-14 shrink-0 rounded-md object-cover" />
      ) : (
        <CapaArte key="arte" title={nome || "Sem título"} className="ds-entrar size-14" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate font-semibold" data-testid="cartao-titulo">{nome || "Sem título"}</p>
        <p className="truncate text-sm text-[var(--ds-texto-2)]">
          {artista}
          {detalhe && ` · ${detalhe}`}
        </p>
        {alturas ? <OndaArquivo alturas={alturas.length > 40 ? alturas.filter((_, i) => i % 2 === 0) : alturas} className="ds-entrar h-4 overflow-hidden" /> : <span aria-hidden="true" className="ds-esqueleto h-4 rounded" />}
      </div>
      <span className="self-start pt-0.5 text-sm tabular-nums text-[var(--ds-texto-2)]">{duracao ? mmss(duracao) : "--:--"}</span>
    </section>
  );
}

/**
 * Seção do envio já concluída, encolhida numa linha-resumo (ex.: "Áudio · Madrugada.mp3 · 3:12 ✓"). Tocar reabre para
 * editar; o botão leva `aria-expanded` e o leitor de tela ouve o resumo inteiro.
 */
export function LinhaResumo({ rotulo, resumo, aberta, aoTocar, controla, testId }: { rotulo: string; resumo: string; aberta: boolean; aoTocar: () => void; controla: string; testId?: string }) {
  return (
    <button
      type="button"
      onClick={aoTocar}
      aria-expanded={aberta}
      aria-controls={controla}
      data-testid={testId}
      className="ds-entrar flex min-h-12 w-full items-center gap-3 rounded-[var(--ds-raio)] px-3 text-left hover:bg-[var(--ds-surface)]"
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]">
        <Check className="size-3.5" weight="bold" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 truncate">
        <span className="font-semibold">{rotulo}</span>
        <span className="text-[var(--ds-texto-2)]"> · {resumo}</span>
      </span>
      <span className="text-sm font-semibold text-[var(--ds-destaque)]">{aberta ? "Fechar" : "Editar"}</span>
    </button>
  );
}
