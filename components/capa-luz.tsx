import type { ReactNode } from "react";

/**
 * Capa parada com luz na borda (#441, checkpoint de design; substituirá o vinil depois do "aprovado"). Quadrada, cantos
 * do Player On (16 px). Um filete âmbar de 3 px percorre o contorno (1 volta a cada 6 s, rastro suave): é uma camada
 * de `conic-gradient` girando atrás da capa, recortada pela borda arredondada, então só `transform` anima (sem layout).
 * Pausado: a luz para e esmaece; o halo da cor da capa (`--ambiente`) fica. Reduzir movimento: luz estática.
 * Nada reage ao áudio (sem AudioContext, #441 item 5).
 */
const LUZ = "conic-gradient(from 0deg, transparent 0 50%, rgb(232 154 60 / 0.25) 70%, rgb(232 154 60 / 0.85) 88%, #f4b562 96%, #fff3df 99%, transparent 100%)";

export function CapaLuz({ capa, tocando, className = "w-[min(78vw,20rem)]" }: { capa: ReactNode; tocando: boolean; className?: string }) {
  return (
    <div aria-hidden="true" data-testid="capa-luz" data-tocando={tocando} className={`relative aspect-square shrink-0 ${className}`}>
      {/* Halo ambiente: a cor dominante da capa, baixa opacidade, fixo. */}
      <span
        className="pointer-events-none absolute -inset-[12%] rounded-[2.5rem] opacity-45 blur-3xl"
        style={{ background: "radial-gradient(closest-side, var(--ambiente), transparent)" }}
      />
      <span className="pointer-events-none absolute -inset-2 overflow-hidden rounded-[1.5rem] opacity-70 blur-md">
        <span
          className="luz-borda absolute top-1/2 left-1/2 aspect-square w-[160%] transition-opacity duration-500"
          style={{ background: LUZ, animationPlayState: tocando ? "running" : "paused", opacity: tocando ? 1 : 0 }}
        />
      </span>
      <div className="relative size-full overflow-hidden rounded-2xl bg-white/10 p-[3px] shadow-[0_24px_44px_-16px_rgb(0_0_0/0.8)]">
        <span
          className="luz-borda pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[150%] transition-opacity duration-500"
          style={{
            background: LUZ,
            animationPlayState: tocando ? "running" : "paused",
            opacity: tocando ? 1 : 0.35,
          }}
        />
        <div className="relative size-full overflow-hidden rounded-[calc(1rem-3px)] [&>*]:size-full [&>*]:!rounded-none">{capa}</div>
      </div>
    </div>
  );
}
