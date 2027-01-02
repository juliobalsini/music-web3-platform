import { Suspense } from "react";

import { VibesFeed } from "@/components/vibes-feed";
import { EstadoVazio } from "@/components/secoes-radio";
import { carregarRadio } from "@/lib/radio/queries";
import { seguidosDe, seguidosDemo } from "@/lib/seguir/queries";
import { getSessaoAny } from "@/lib/session";
import { carregarStories } from "@/lib/stories/queries";
import { montarVibes } from "@/lib/vibes/queries";

export const metadata = { title: "Vibes · radioOn" };

async function Conteudo() {
  const [radio, todosStories, sessao] = await Promise.all([carregarRadio(), carregarStories().catch(() => []), getSessaoAny().catch(() => null)]);
  const [reais, demo] = await Promise.all([
    sessao && !sessao.anonimo ? seguidosDe(sessao.supabase, sessao.userId).catch(() => [] as string[]) : ([] as string[]),
    seguidosDemo(),
  ]);
  const seguidos = [...new Set([...reais, ...demo])];
  const agora = new Date().getTime();
  // Feed da plataforma (#506): músicas, stories, artistas e playlists misturados no servidor; nunca vazio enquanto houver faixas.
  const itens = await montarVibes(radio, todosStories, new Set(seguidos), agora);
  if (itens.length === 0) return <EstadoVazio />;
  return <VibesFeed itens={itens} seguidos={seguidos} agora={agora} />;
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
