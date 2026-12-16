import type { ReactNode } from "react";

/**
 * Vinil central com a capa como selo (#404, identidade da marca; substitui a capa quadrada com disco atrás da #386).
 * Tocando, gira devagar (1 volta a cada 10 s); pausado, congela onde está. Com "reduzir movimento" (sistema ou
 * Configurações) não gira (`.vinil-giro` em globals.css). `rotulo` é a arte da faixa, recortada em círculo.
 */
export function CapaVinil({ rotulo, tocando, className = "w-[min(86vw,26rem)]" }: { rotulo: ReactNode; tocando: boolean; className?: string }) {
  return (
    <div aria-hidden="true" data-testid="vinil" data-tocando={tocando} className={`relative aspect-square shrink-0 ${className}`}>
      <div
        className="vinil-giro relative size-full rounded-full shadow-[0_24px_44px_-16px_rgb(0_0_0/0.8)] ring-1 ring-white/15"
        style={{
          background: "repeating-radial-gradient(circle at center, #0b0e15 0 1.5px, #232a3a 1.5px 3px)",
          animationPlayState: tocando ? "running" : "paused",
        }}
      >
        {/* Reflexos impressos nos sulcos: giram junto e deixam o movimento visível. */}
        <span
          className="absolute inset-0 rounded-full"
          style={{ background: "conic-gradient(from 0deg, rgb(255 255 255 / 0.12), transparent 14%, transparent 36%, rgb(232 154 60 / 0.16) 44%, transparent 54%, transparent 78%, rgb(255 255 255 / 0.08) 88%, rgb(255 255 255 / 0.12))" }}
        />
        {/* Selo: a capa em círculo, 40% do disco, com o furo central. */}
        <div className="absolute inset-[30%] overflow-hidden rounded-full ring-2 ring-black/60 [&>*]:size-full [&>*]:!rounded-full">{rotulo}</div>
        <span className="absolute left-1/2 top-1/2 size-[3.5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#07090f] ring-1 ring-white/20" />
      </div>
      {/* Brilho fixo (a luz não gira com o disco). */}
      <span
        className="pointer-events-none absolute inset-0 rounded-full opacity-60 mix-blend-screen"
        style={{ background: "conic-gradient(from 210deg, transparent 0 8%, rgb(255 255 255 / 0.14) 12%, transparent 18% 58%, rgb(255 255 255 / 0.1) 62%, transparent 68%)" }}
      />
    </div>
  );
}
