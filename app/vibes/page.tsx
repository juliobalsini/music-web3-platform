import { Suspense } from "react";

import { VibesFeed } from "@/components/vibes-feed";
import { EstadoVazio } from "@/components/secoes-radio";
import { carregarRadio } from "@/lib/radio/queries";
import { seguidosDe, seguidosDemo } from "@/lib/seguir/queries";
import { getSessaoAny } from "@/lib/session";

export const metadata = { title: "Vibes · radioOn" };

async function Conteudo() {
  const [radio, sessao] = await Promise.all([carregarRadio(), getSessaoAny().catch(() => null)]);
  const [reais, demo] = await Promise.all([
    sessao && !sessao.anonimo ? seguidosDe(sessao.supabase, sessao.userId).catch(() => [] as string[]) : ([] as string[]),
    seguidosDemo(),
  ]);
  // Descoberta primeiro: pouco ouvidas, depois novidades, depois o resto (sem algoritmo pago). Nunca vazio enquanto houver faixas.
  const vistos = new Set<string>();
  const ordem = [...radio.descobertas, ...radio.novidades, ...radio.faixas].filter((f) => !vistos.has(f.id) && vistos.add(f.id)).slice(0, 20);
  if (ordem.length === 0) return <EstadoVazio />;
  return <VibesFeed faixas={ordem} seguidos={[...new Set([...reais, ...demo])]} />;
}

export default function VibesPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4">
      <h1 className="sr-only">Vibes</h1>
      <Suspense>
        <Conteudo />
      </Suspense>
    </main>
  );
}
