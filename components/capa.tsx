"use client";
/* eslint-disable @next/next/no-img-element -- capas vêm do bucket por URL assinada; sem otimizador (cota). */

import { useId, useState } from "react";

import { capaSvgInterno, type PartesCapa } from "@/lib/radio/capa-svg";
import { capaGerada } from "@/lib/radio/rules";

/** Arte gerada (SVG): gradiente do par de cores, textura, anéis e glifo; tudo derivado do título. */
/** `cobrir`: preenche qualquer proporção (corta as bordas) e sem cantos, para fundos de ponta a ponta (topo do perfil). */
export function CapaArte({
  title,
  className = "",
  redonda = false,
  cobrir = false,
  partes = "tudo",
}: {
  title: string;
  className?: string;
  redonda?: boolean;
  cobrir?: boolean;
  partes?: PartesCapa;
}) {
  const uid = useId().replace(/:/g, "");
  const c = capaGerada(title);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      data-testid="capa-gerada"
      data-glifo={c.glifo}
      data-textura={c.textura}
      data-partes={partes === "tudo" ? undefined : partes}
      preserveAspectRatio={cobrir ? "xMidYMid slice" : undefined}
      className={`${className} ${redonda ? "rounded-full" : cobrir ? "" : "rounded-md"} shrink-0 select-none overflow-hidden`}
      // Markup 100% derivado do hash do título (números e cores), sem texto do usuário.
      dangerouslySetInnerHTML={{ __html: capaSvgInterno(title, uid, partes) }}
    />
  );
}

/** Capa da faixa: imagem do bucket ou arte gerada a partir do título (determinística). */
export function Capa({
  id,
  title,
  hasCover,
  className = "size-12",
  redonda = false,
  cobrir = false,
  prioridade = false,
  glifoContido = false,
}: {
  id: string;
  title: string;
  hasCover: boolean;
  className?: string;
  redonda?: boolean;
  /** Preenche o espaço (corta as bordas), para fundos de card. */
  cobrir?: boolean;
  /** Carrega já (sem `lazy`): card na tela ou o próximo (pré-carregar). */
  prioridade?: boolean;
  /** Com `cobrir`, a arte gerada cobre o espaço só com o fundo e o ícone fica contido (~32 % da largura), sem estourar (Vibes, #497). */
  glifoContido?: boolean;
}) {
  const [falhou, setFalhou] = useState(false);
  const forma = redonda ? "rounded-full" : "rounded-md";
  if (hasCover && !falhou) {
    return (
      <img
        src={`/api/tracks/${id}/capa`}
        alt=""
        loading={prioridade ? undefined : "lazy"}
        decoding="async"
        onError={() => setFalhou(true)}
        className={`${className} ${forma} shrink-0 bg-fundo-2 object-cover`}
      />
    );
  }
  if (cobrir && glifoContido) {
    return (
      <div className={`${className} overflow-hidden`}>
        <CapaArte title={title} partes="fundo" cobrir className="absolute inset-0 size-full" />
        <CapaArte title={title} partes="glifo" className="absolute top-[36%] left-1/2 w-1/2 max-w-56 -translate-x-1/2 -translate-y-1/2" />
      </div>
    );
  }
  return <CapaArte title={title} className={className} redonda={redonda} cobrir={cobrir} />;
}
