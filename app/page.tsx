import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EsqueletoRadio } from "@/components/esqueleto-radio";
import { RadioConteudo } from "@/components/radio-conteudo";
import { destinoFiltroAntigo } from "@/lib/menu";

export default async function Radio({ searchParams }: PageProps<"/">) {
  // Chips da Rádio saíram (#432): links antigos com ?f= vão para o Explorar (307 antes do streaming).
  const destino = destinoFiltroAntigo((await searchParams).f);
  if (destino) redirect(destino);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4">
      <h1 className="sr-only">radioOn · Rádio</h1>
      <Suspense fallback={<EsqueletoRadio />}>
        <RadioConteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
