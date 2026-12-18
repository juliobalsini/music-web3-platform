import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PrototipoLuz } from "@/components/prototipo-luz";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";
import { carregarRadio } from "@/lib/radio/queries";

export const metadata: Metadata = { title: "Protótipo · Player", robots: { index: false, follow: false } };

/** Checkpoint de design do #441 (capa parada com luz na borda): só fora de produção; o player real segue com o vinil. */
export default async function PrototipoPlayer() {
  if (ehProducao()) notFound();
  const radio = await carregarRadio();
  return (
    <Tela>
      <h1 className="text-2xl font-bold">Protótipo · player com luz</h1>
      <PrototipoLuz faixas={radio.faixas.slice(0, 5)} />
    </Tela>
  );
}
