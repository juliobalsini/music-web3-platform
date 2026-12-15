import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Prototipo386, type Params386, type Tela386 } from "@/components/prototipo/prototipo-386";
import { ehProducao } from "@/lib/ambiente";

// Checkpoint de design da #386: só fora de produção (prévias e E2E); em produção responde 404.
export const metadata = { title: "Protótipos #386 · radioOn", robots: { index: false, follow: false } };

const TELAS: readonly Tela386[] = ["envio", "playlist", "player"];

async function Conteudo({ searchParams }: Pick<PageProps<"/prototipo/386">, "searchParams">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tela = TELAS.find((t) => t === um(q.tela)) ?? null;
  const etapa = Math.min(3, Math.max(0, Number.parseInt(um(q.etapa) || "1", 10) - 1 || 0));
  const inicial: Params386 = {
    tela,
    etapa,
    modo: um(q.modo) === "album" ? "album" : "single",
    vazio: um(q.vazio) === "1",
    tocando: um(q.tocando) !== "0",
  };
  return <Prototipo386 key={JSON.stringify(inicial)} inicial={inicial} />;
}

export default function Prototipo386Page({ searchParams }: PageProps<"/prototipo/386">) {
  return (
    <Suspense>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
