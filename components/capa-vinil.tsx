import type { ReactNode } from "react";

/**
 * Capa quadrada e parada com o vinil saindo por trás (#386). Tocando, o disco desliza para a direita e gira
 * (9 s por volta); pausado, volta meio escondido e congela. `prefers-reduced-motion` zera giro e deslize (globals.css).
 * `capa` e `rotulo` recebem a mesma arte (o rótulo do disco é a capa em miniatura, girando junto).
 */
export function CapaVinil({ capa, rotulo, tocando, className = "w-[min(86vw,26rem)]" }: { capa: ReactNode; rotulo: ReactNode; tocando: boolean; className?: string }) {
  return (
    <div aria-hidden="true" data-testid="vinil" data-tocando={tocando} className={`relative aspect-[100/76] shrink-0 ${className}`}>
      {/* Disco: 72% da largura, centrado na altura; a borda direita encosta na borda do conjunto quando toca. */}
      <div
        className="absolute left-[28%] top-[2%] aspect-square w-[72%] transition-transform duration-700 ease-[var(--ds-ease)]"
        style={{ transform: tocando ? "translateX(0)" : "translateX(-22%)" }}
      >
        <div
          className="relative size-full rounded-full shadow-[0_20px_36px_-14px_rgb(0_0_0/0.75)] ring-1 ring-white/15"
          style={{
            background: "repeating-radial-gradient(circle at center, #0b0e15 0 1.5px, #232a3a 1.5px 3px)",
            animation: "girar 9s linear infinite",
            animationPlayState: tocando ? "running" : "paused",
          }}
        >
          {/* Reflexos impressos nos sulcos: giram junto e mostram o movimento mesmo com o rótulo atrás da capa. */}
          <span
            className="absolute inset-0 rounded-full"
            style={{ background: "conic-gradient(from 0deg, rgb(255 255 255 / 0.12), transparent 14%, transparent 36%, rgb(232 154 60 / 0.16) 44%, transparent 54%, transparent 78%, rgb(255 255 255 / 0.08) 88%, rgb(255 255 255 / 0.12))" }}
          />
          <div className="absolute inset-[33%] overflow-hidden rounded-full ring-1 ring-black/60 [&>*]:size-full [&>*]:!rounded-full">{rotulo}</div>
          <span className="absolute left-1/2 top-1/2 size-[3.5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#07090f]" />
        </div>
        {/* Brilho fixo (a luz não gira com o disco). */}
        <span
          className="pointer-events-none absolute inset-0 rounded-full opacity-60 mix-blend-screen"
          style={{ background: "conic-gradient(from 210deg, transparent 0 8%, rgb(255 255 255 / 0.14) 12%, transparent 18% 58%, rgb(255 255 255 / 0.1) 62%, transparent 68%)" }}
        />
      </div>
      {/* Capa: quadrada, parada, por cima do disco. */}
      <div className="absolute left-0 top-0 z-10 aspect-square w-[76%] overflow-hidden rounded-xl shadow-[0_24px_40px_-16px_rgb(0_0_0/0.8)] [&>*]:size-full [&>*]:!rounded-none">
        {capa}
      </div>
    </div>
  );
}
