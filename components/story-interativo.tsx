"use client";

import { useEffect, useRef, useState } from "react";

import { DesenhoInterativo } from "@/components/figurinhas/interativas";
import { useAgora } from "@/components/use-agora";
import { ALTURA, LARGURA } from "@/lib/stories/editor";
import { areaOpcao, caixaInterativo, percentuais, restante, type EnqueteStory, type Interativo } from "@/lib/stories/interativos";

type Resultado = { votos: [number, number]; meu: 0 | 1 | null; dono: boolean };

/**
 * Enquete ou contagem por cima do story (#387, fatia 3). Ocupa o mesmo retângulo 9:16 da imagem (`object-contain`) e usa
 * as unidades do palco do editor (1080 × 1920), então a figurinha cai exatamente onde a pessoa a deixou.
 */
export function CamadaInterativa({ storyId, interativo }: { storyId: string; interativo: Interativo }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / LARGURA));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const c = caixaInterativo(interativo.tipo);
  const i = interativo;
  return (
    <div
      ref={caixa}
      data-testid="story-interativo"
      className="pointer-events-none absolute top-1/2 left-1/2 z-[5] aspect-[9/16] w-[min(100%,calc(100dvh*9/16))] -translate-x-1/2 -translate-y-1/2 overflow-hidden"
    >
      {k > 0 && (
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: LARGURA, height: ALTURA, transform: `scale(${k})` }}>
          <div className="absolute" style={{ left: i.x, top: i.y, transform: `rotate(${i.rotacao}rad) scale(${i.escala})` }}>
            <div
              className="pointer-events-auto absolute"
              style={{ left: -c.largura / 2, top: -c.altura / 2, width: c.largura, height: c.altura, filter: "drop-shadow(0 10px 18px rgb(0 0 0 / 0.35))" }}
            >
              {i.tipo === "enquete" ? <Enquete key={storyId} storyId={storyId} i={i} /> : <Contagem i={i} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const cheio = { width: "100%", height: "100%", display: "block" } as const;

function Contagem({ i }: { i: Extract<Interativo, { tipo: "contagem" }> }) {
  const agora = useAgora(1000);
  const r = restante(i.alvo, agora);
  return (
    <>
      <DesenhoInterativo i={i} agora={agora} style={cheio} />
      {r.chegou && <span className="sr-only">Já saiu.</span>}
    </>
  );
}

function Enquete({ storyId, i }: { storyId: string; i: EnqueteStory }) {
  const [res, setRes] = useState<Resultado | null>(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/stories/${storyId}/enquete`)
      .then((r) => (r.ok ? (r.json() as Promise<Resultado>) : null))
      .then((j) => vivo && j && setRes(j))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [storyId]);

  const mostrar = res && (res.meu !== null || res.dono);
  async function votar(opcao: 0 | 1) {
    if (enviando || res?.meu != null) return;
    const antes = res;
    const base = res?.votos ?? [0, 0];
    // Mostra o resultado na hora; o servidor confirma (e devolve o voto que vale, se já havia um).
    setRes({ votos: opcao === 0 ? [base[0] + 1, base[1]] : [base[0], base[1] + 1], meu: opcao, dono: res?.dono ?? false });
    setEnviando(true);
    try {
      const r = await fetch(`/api/stories/${storyId}/enquete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opcao }) });
      if (r.ok) setRes((await r.json()) as Resultado);
      else setRes(antes);
    } catch {
      setRes(antes);
    } finally {
      setEnviando(false);
    }
  }

  const pct = mostrar ? percentuais(res.votos) : null;
  return (
    <div role="group" aria-label={`Enquete${i.pergunta ? `: ${i.pergunta}` : ""}`} className="relative size-full">
      <DesenhoInterativo i={i} agora={0} votos={mostrar ? res.votos : undefined} style={cheio} />
      {([0, 1] as const).map((n) => {
        const a = areaOpcao(n);
        const meu = res?.meu === n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => void votar(n)}
            aria-pressed={meu}
            aria-disabled={res?.meu != null}
            aria-label={pct ? `${i.opcoes[n]}: ${pct[n]}%${meu ? ", seu voto" : ""}` : `Votar em ${i.opcoes[n]}`}
            className="absolute touch-manipulation rounded-full transition-transform duration-150 outline-offset-4 focus-visible:outline-[6px] focus-visible:outline-white active:scale-[0.97] motion-reduce:transition-none"
            style={{
              left: `${a.left * 100}%`,
              top: `${a.top * 100}%`,
              width: `${a.width * 100}%`,
              height: `${a.height * 100}%`,
              boxShadow: meu ? "inset 0 0 0 6px rgb(0 17 42 / 0.85)" : undefined,
              cursor: res?.meu != null ? "default" : "pointer",
            }}
          />
        );
      })}
      <p aria-live="polite" className="sr-only">
        {pct && res?.meu != null ? `Voto registrado. ${i.opcoes[0]}: ${pct[0]}%. ${i.opcoes[1]}: ${pct[1]}%.` : ""}
      </p>
    </div>
  );
}
