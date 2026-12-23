import type { ReactNode } from "react";

/**
 * Capa do player cheio por tipo de capa (#473; substitui a luz âmbar da #441). Mesma área e posição nos dois casos.
 * - Sem foto (arte gerada): vinil girando devagar (1 volta a cada 10 s) com a arte como selo central; para ao pausar.
 * - Com foto: capa quadrada parada, cantos arredondados, sombra suave e halo discreto da cor dominante (`--ambiente`).
 * Só `transform`/`opacity` (sem layout, sem AudioContext). Reduzir movimento: vinil parado.
 */
export function CapaPlayer({ capa, tocando, hasCover, className = "w-[min(78vw,20rem)]" }: { capa: ReactNode; tocando: boolean; hasCover: boolean; className?: string }) {
  return (
    <div aria-hidden="true" data-testid="capa-player" data-tipo={hasCover ? "foto" : "vinil"} data-tocando={tocando} className={`relative aspect-square shrink-0 ${className}`}>
      {hasCover ? (
        <>
          <span
            className="pointer-events-none absolute -inset-[12%] rounded-[2.5rem] opacity-45 blur-3xl"
            style={{ background: "radial-gradient(closest-side, var(--ambiente), transparent)" }}
          />
          <div className="relative size-full overflow-hidden rounded-2xl shadow-[0_24px_44px_-16px_rgb(0_0_0/0.8)] [&>*]:size-full [&>*]:!rounded-none">{capa}</div>
        </>
      ) : (
        <div
          data-testid="vinil"
          className="vinil-gira relative size-full rounded-full bg-[radial-gradient(circle,#1a1f2b_0_30%,#0b0e15_31%_100%)] shadow-[0_24px_44px_-16px_rgb(0_0_0/0.8)]"
          style={{ animationPlayState: tocando ? "running" : "paused" }}
        >
          {/* Sulcos */}
          <span className="absolute inset-[4%] rounded-full" style={{ background: "repeating-radial-gradient(circle, transparent 0 3px, rgb(255 255 255 / 0.05) 3px 4px)" }} />
          {/* Selo central com a arte */}
          <span className="absolute top-1/2 left-1/2 size-[42%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full ring-4 ring-black/60 [&>*]:size-full [&>*]:!rounded-none">{capa}</span>
          <span className="absolute top-1/2 left-1/2 size-[5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />
        </div>
      )}
    </div>
  );
}
