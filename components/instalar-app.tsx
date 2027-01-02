"use client";

import { DownloadSimpleIcon as Download, XIcon as X } from "@phosphor-icons/react";
import { useState } from "react";

import { PainelInferior } from "@/components/ds/interativos";
import { fecharAviso, instalarNativo, useInstalar } from "@/lib/instalar-cliente";
import { sobDemanda } from "@/lib/sob-demanda";

const TITULO = "Instalar a radioOn";

// Os passos ilustrados só baixam quando o painel vai abrir (DECISIONS 216).
const passos = sobDemanda(() => import("@/components/instalar-passos"));

/** Ação de instalar: um toque abre a instalação nativa; sem ela, abre o painel com passos. */
function useAcaoInstalar() {
  const { modo, aviso } = useInstalar();
  const [painel, setPainel] = useState(false);
  const mod = passos.useModulo(painel);
  const instalar = async () => {
    if (modo === "nativo" && (await instalarNativo())) return;
    setPainel(true);
  };
  const painelUi =
    modo && modo !== "nativo" && mod ? (
      <PainelInferior aberto={painel} aoFechar={() => setPainel(false)} titulo={TITULO}>
        <mod.ComoInstalar modo={modo} />
      </PainelInferior>
    ) : null;
  // Pré-carga dos passos no primeiro toque do botão (a instalação nativa não usa o painel).
  const precarregar = modo && modo !== "nativo" ? passos.carregar : undefined;
  return { modo, aviso, instalar, precarregar, painelUi };
}

/** Item "Instalar a radioOn" da gaveta ☰ (some com o app já instalado ou sem suporte). */
export function ItemInstalar({ className }: { className: string }) {
  const { modo, instalar, precarregar, painelUi } = useAcaoInstalar();
  if (!modo) return null;
  return (
    <>
      <button type="button" onClick={instalar} onPointerDown={precarregar} onFocus={precarregar} data-testid="instalar-gaveta" className={`${className} w-full text-left`}>
        <Download className="size-5 text-brand" aria-hidden="true" />
        {TITULO}
      </button>
      {painelUi}
    </>
  );
}

/** Aviso discreto na Home a partir da 2ª visita; fechado, volta só depois de 14 dias. */
export function AvisoInstalar() {
  const { modo, aviso, instalar, precarregar, painelUi } = useAcaoInstalar();
  if (!modo) return null;
  return (
    <>
      {aviso && (
        <section aria-label={TITULO} data-testid="instalar-aviso" className="ds-subir flex items-center gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] py-2 pl-3 pr-1">
          <Download className="size-5 shrink-0 text-[var(--ds-destaque)]" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm font-semibold">Tenha a radioOn na tela do celular</p>
          <button type="button" onClick={instalar} onPointerDown={precarregar} onFocus={precarregar} className="foco-claro min-h-11 rounded-lg bg-[var(--ds-destaque)] px-3 text-sm font-semibold text-[var(--ds-sobre-destaque)]">
            Instalar
          </button>
          <button type="button" onClick={fecharAviso} aria-label="Fechar aviso de instalação" className="foco-claro grid size-11 shrink-0 place-items-center rounded-full text-[var(--ds-texto-2)]">
            <X className="size-5" aria-hidden="true" />
          </button>
        </section>
      )}
      {painelUi}
    </>
  );
}
