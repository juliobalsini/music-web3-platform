import Link from "next/link";
import type { ReactNode } from "react";

import { Capa, CapaArte } from "@/components/capa";
import { Prateleira, Trilho } from "@/components/ds/interativos";

/**
 * Blocos dos painéis do dono v2 (#406): só estatística — número grande com rótulo curto, gráficos, fotos e capas com
 * o valor por cima. Sem metas, ajuda nem botões de ação; quem chama omite o bloco sem dado.
 */

/** Bloco com título curto; o número ou o gráfico fala sozinho. */
export function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

/** Número grande com rótulo pequeno embaixo (sem caixa); variação contra a semana anterior, se houver base. */
export function Numero({ valor, rotulo, variacao, testId }: { valor: string; rotulo: string; variacao?: number | null; testId?: string }) {
  return (
    <p className="flex flex-col" data-testid={testId}>
      <span className="text-4xl font-black tracking-tight tabular-nums">{valor}</span>
      <span className="text-sm text-[var(--ds-texto-2)]">
        {rotulo}
        {variacao != null && variacao !== 0 && (
          <span className={`ml-1.5 font-semibold tabular-nums ${variacao > 0 ? "text-[var(--ds-ok)]" : ""}`}>
            <span aria-hidden="true">{variacao > 0 ? "▲" : "▼"}</span> {Math.abs(variacao)}%
            <span className="sr-only"> {variacao > 0 ? "a mais" : "a menos"} que na semana anterior</span>
          </span>
        )}
      </span>
    </p>
  );
}

/** Fileira de números grandes. */
export function Numeros({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end gap-x-8 gap-y-4">{children}</div>;
}

export type CapaComNumero = { id: string; titulo: string; numero: string; href: string; faixa?: { hasCover: boolean } };

/** Linha de capas com um número sobre a capa (escutas, vezes ouvida…). */
export function CapasComNumero({ titulo, itens, testId }: { titulo: string; itens: CapaComNumero[]; testId?: string }) {
  if (itens.length === 0) return null;
  return (
    <Prateleira titulo={titulo} total={itens.length} data-testid={testId}>
      <Trilho visiveis={2.6}>
        {itens.map((c) => (
          <li key={c.id} className="snap-start">
            <Link href={c.href} className="foco-claro block rounded-xl">
              <span className="relative block">
                {c.faixa ? (
                  <Capa id={c.id} title={c.titulo} hasCover={c.faixa.hasCover} className="aspect-square h-auto w-full rounded-xl" />
                ) : (
                  <CapaArte title={c.titulo} className="aspect-square h-auto w-full rounded-xl" />
                )}
                <span className="absolute bottom-1.5 left-2 text-2xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgb(0_0_0/0.6)] tabular-nums">{c.numero}</span>
              </span>
              <span className="mt-1.5 block truncate text-sm font-semibold">{c.titulo}</span>
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Capa grande do destaque (faixa top, playlist em alta) com o número ao lado. */
export function Destaque({ id, titulo, rotulo, numero, apoio, href, faixa, testId }: { id: string; titulo: string; rotulo: string; numero: string; apoio: string; href: string; faixa?: { hasCover: boolean }; testId?: string }) {
  return (
    <section aria-label={rotulo} data-testid={testId}>
      <Link href={href} className="foco-claro flex items-center gap-4 rounded-2xl">
        {faixa ? <Capa id={id} title={titulo} hasCover={faixa.hasCover} className="size-28 rounded-2xl" /> : <CapaArte title={titulo} className="size-28 rounded-2xl" />}
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-semibold text-[var(--ds-destaque)]">{rotulo}</span>
          <span className="truncate text-xl font-bold">{titulo}</span>
          <span className="text-3xl font-black tabular-nums">{numero}</span>
          <span className="text-sm text-[var(--ds-texto-2)]">{apoio}</span>
        </span>
      </Link>
    </section>
  );
}
