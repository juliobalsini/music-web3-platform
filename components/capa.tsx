"use client";
/* eslint-disable @next/next/no-img-element -- capas vêm do bucket por URL assinada; sem otimizador (cota). */

import { useId, useState } from "react";

import { capaSvgInterno, layoutCapa } from "@/lib/radio/capa-svg";
import { capaGerada } from "@/lib/radio/rules";

/** Miniatura (< 64 px, classe `size-N` com N < 16): só o gráfico com a inicial. */
const ehMini = (className: string) => {
  const m = className.match(/(?:^|\s)size-(\d+)(?:\s|$)/);
  return !!m && Number(m[1]) < 16;
};

/** Arte gerada v2 (SVG): fundo geométrico por gênero + tipografia do título e artista (texto escapado em nós SVG). */
export function CapaArte({ title, artista, genero, clima, className = "", redonda = false }: { title: string; artista?: string | null; genero?: string | null; clima?: string | null; className?: string; redonda?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const c = capaGerada(title);
  const mini = ehMini(className);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      data-testid="capa-gerada"
      data-glifo={layoutCapa(title)}
      data-textura={c.textura}
      className={`${className} ${redonda ? "rounded-full" : "rounded-md"} shrink-0 select-none overflow-hidden`}
      // Markup 100% derivado do hash do título (números e cores), sem texto do usuário.
      dangerouslySetInnerHTML={{ __html: capaSvgInterno(title, uid, { artista, genero, clima, mini }) }}
    />
  );
}

/** Capa da faixa: imagem do bucket ou arte gerada a partir do título (determinística). */
export function Capa({
  id,
  title,
  hasCover,
  artista,
  genero,
  clima,
  className = "size-12",
  redonda = false,
}: {
  id: string;
  title: string;
  hasCover: boolean;
  artista?: string | null;
  genero?: string | null;
  clima?: string | null;
  className?: string;
  redonda?: boolean;
}) {
  const [falhou, setFalhou] = useState(false);
  const forma = redonda ? "rounded-full" : "rounded-md";
  if (hasCover && !falhou) {
    return (
      <img
        src={`/api/tracks/${id}/capa`}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFalhou(true)}
        className={`${className} ${forma} shrink-0 bg-fundo-2 object-cover`}
      />
    );
  }
  return <CapaArte title={title} artista={artista} genero={genero} clima={clima} className={className} redonda={redonda} />;
}
