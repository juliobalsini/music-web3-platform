"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Topo do perfil do artista (#274): a foto encolhe ao rolar (CSS `.topo-artista`, por rolagem) e, quando o nome
 * sai da tela, ele aparece na barra superior. A barra é só visual (o h1 segue no topo para leitores de tela).
 */
export function TopoArtista({ nome, children, className }: { nome: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [naBarra, setNaBarra] = useState(false);
  useEffect(() => {
    const alvo = ref.current?.querySelector("h1");
    if (!alvo || typeof IntersectionObserver === "undefined") return;
    // A barra superior tem 3,5 rem (56 px): o nome passa a ela quando some por baixo dela.
    const obs = new IntersectionObserver(([e]) => setNaBarra(!e.isIntersecting && e.boundingClientRect.top < 64), { rootMargin: "-56px 0px 0px 0px" });
    obs.observe(alvo);
    return () => obs.disconnect();
  }, []);
  return (
    <>
      <div ref={ref} data-testid="topo-foto" className={`topo-artista ${className ?? ""}`}>
        {children}
      </div>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-40" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex h-14 w-full max-w-md items-end justify-center px-4 pb-3">
          <span
            data-testid="nome-na-barra"
            data-visivel={naBarra ? "" : undefined}
            translate="no"
            className="nome-na-barra max-w-[42%] truncate text-base font-bold text-tinta"
          >
            {nome}
          </span>
        </div>
      </div>
    </>
  );
}
