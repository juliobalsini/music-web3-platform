import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NumerosPrototipo } from "@/components/numeros-prototipo";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";

export const metadata: Metadata = { title: "Protótipo · Seus números", robots: { index: false, follow: false } };

/** Checkpoint de design do "Seus números" (#428, fatia 1): só fora de produção, dados de demonstração; `?aba=`, `?periodo=`. */
export default async function PrototipoNumeros({ searchParams }: PageProps<"/prototipo/numeros">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const aba = q.aba === "artista" || q.aba === "playlister" ? q.aba : "ouvinte";
  const periodo = q.periodo === "30" ? "30" : "7";
  return (
    <Tela>
      <NumerosPrototipo key={`${aba}-${periodo}`} abaInicial={aba} periodoInicial={periodo} />
    </Tela>
  );
}
