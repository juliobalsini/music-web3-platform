import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Prototipo387, type Params387, type Tela387 } from "@/components/prototipo/prototipo-387";
import { ehProducao } from "@/lib/ambiente";

// Checkpoint de design da #387: só fora de produção (prévias e E2E); em produção responde 404.
export const metadata = { title: "Protótipos #387 · radioOn", robots: { index: false, follow: false } };

const TELAS: readonly Tela387[] = ["editor", "texto", "figurinhas", "composicao", "musica", "pacote", "icones"];

async function Conteudo({ searchParams }: Pick<PageProps<"/prototipo/387">, "searchParams">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tamanho = um(q.tamanho);
  const inicial: Params387 = {
    tela: TELAS.find((t) => t === um(q.tela)) ?? null,
    arrastando: um(q.arrastando) === "1",
    tamanho: tamanho === "pequeno" || tamanho === "grande" ? tamanho : "medio",
  };
  return <Prototipo387 key={JSON.stringify(inicial)} inicial={inicial} />;
}

export default function Prototipo387Page({ searchParams }: PageProps<"/prototipo/387">) {
  return (
    <Suspense>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
