import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EsqueletoRadio } from "@/components/esqueleto-radio";
import { RadioConteudo } from "@/components/radio-conteudo";
import { ehProducao } from "@/lib/ambiente";

export const metadata: Metadata = { title: "Protótipo · Rádio", robots: { index: false, follow: false } };

/** Checkpoint de design do Player On (#436, fatia 1): a Rádio de verdade com o cartão v2; só fora de produção. */
export default async function PrototipoRadio({ searchParams }: PageProps<"/prototipo/radio">) {
  if (ehProducao()) notFound();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4">
      <h1 className="sr-only">radioOn · Rádio (protótipo)</h1>
      <Suspense fallback={<EsqueletoRadio />}>
        <RadioConteudo searchParams={searchParams} cartaoV2 />
      </Suspense>
    </main>
  );
}
