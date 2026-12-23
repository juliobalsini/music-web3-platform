import { Suspense } from "react";

import { VibesFeed } from "@/components/vibes-feed";
import { EstadoVazio } from "@/components/secoes-radio";
import { carregarRadio } from "@/lib/radio/queries";

export const metadata = { title: "Vibes · radioOn" };

async function Conteudo() {
  const radio = await carregarRadio();
  // Descoberta primeiro: pouco ouvidas, depois novidades, depois o resto (sem algoritmo pago). Nunca vazio enquanto houver faixas.
  const vistos = new Set<string>();
  const ordem = [...radio.descobertas, ...radio.novidades, ...radio.faixas].filter((f) => !vistos.has(f.id) && vistos.add(f.id)).slice(0, 20);
  if (ordem.length === 0) return <EstadoVazio />;
  return <VibesFeed faixas={ordem} />;
}

export default function VibesPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 px-4">
      <h1 className="sr-only">Vibes</h1>
      <Suspense>
        <Conteudo />
      </Suspense>
    </main>
  );
}
