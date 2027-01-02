"use client";

import { CheckIcon as Check, CopyIcon as Copy, DownloadSimpleIcon as Download, DotsThreeVerticalIcon as EllipsisVertical, ExportIcon as Share, PlusSquareIcon as SquarePlus } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";

import { botao } from "@/components/ui";
import type { ModoInstalar } from "@/lib/instalar-cliente";

// Passos do painel "Instalar a radioOn": baixados só ao abrir o painel (DECISIONS 216).

/** Um passo ilustrado: número, ícone do botão que a pessoa vai procurar e o texto curto. */
function Passo({ n, icone, children }: { n: number; icone: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-3">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--ds-destaque)] text-sm font-bold tabular-nums text-[var(--ds-sobre-destaque)]">
        {n}
      </span>
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--ds-surface-2)] text-[var(--ds-destaque)]">
        {icone}
      </span>
      <span className="text-pretty">{children}</span>
    </li>
  );
}

function CopiarLink() {
  const [copiado, setCopiado] = useState<boolean | null>(null);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/`;
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm text-[var(--ds-texto-2)]">
        Link
        <input id="instalar-link" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-h-11 rounded-lg bg-[var(--ds-surface)] px-3 text-base text-[var(--ds-texto)]" />
      </label>
      <button
        type="button"
        className={botao}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopiado(true);
          } catch {
            (document.getElementById("instalar-link") as HTMLInputElement | null)?.select();
            setCopiado(false);
          }
        }}
      >
        {copiado ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
        {copiado ? "Link copiado" : "Copiar link"}
      </button>
      <p role="status" className="min-h-5 text-sm text-[var(--ds-texto-2)]">
        {copiado === true ? "Cole no navegador (Chrome ou Safari)." : copiado === false ? "Não deu para copiar: segure o link acima e copie." : ""}
      </p>
    </div>
  );
}

/** Conteúdo do painel de instalação para cada navegador. */
export function ComoInstalar({ modo }: { modo: Exclude<ModoInstalar, "nativo"> }) {
  if (modo === "interno")
    return (
      <div data-testid="instalar-interno" className="flex flex-col gap-4">
        <p className="text-pretty">
          <strong>Abra no navegador para instalar.</strong> Toque em ⋯ e escolha &ldquo;Abrir no navegador&rdquo;, ou copie o link.
        </p>
        <CopiarLink />
      </div>
    );
  return modo === "ios" ? (
    <ol data-testid="instalar-passos" className="flex flex-col gap-2">
      <Passo n={1} icone={<Share className="size-6" aria-hidden="true" />}>Toque em <strong>Compartilhar</strong> na barra do Safari</Passo>
      <Passo n={2} icone={<SquarePlus className="size-6" aria-hidden="true" />}>Escolha <strong>Adicionar à Tela de Início</strong></Passo>
      <Passo n={3} icone={<Check className="size-6" aria-hidden="true" />}>Toque em <strong>Adicionar</strong></Passo>
    </ol>
  ) : (
    <ol data-testid="instalar-passos" className="flex flex-col gap-2">
      <Passo n={1} icone={<EllipsisVertical className="size-6" aria-hidden="true" />}>Toque no menu <strong>⋮</strong> do navegador</Passo>
      <Passo n={2} icone={<Download className="size-6" aria-hidden="true" />}>Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong></Passo>
      <Passo n={3} icone={<Check className="size-6" aria-hidden="true" />}>Toque em <strong>Instalar</strong></Passo>
    </ol>
  );
}
