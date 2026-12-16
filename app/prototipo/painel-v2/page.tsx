import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PainelV2Prototipo } from "@/components/painel-v2-prototipo";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";

export const metadata: Metadata = { title: "Protótipo · Painéis v2", robots: { index: false, follow: false } };

/** Checkpoint de design dos painéis do dono (#406, fatia 1): só fora de produção, dados de demonstração; `?aba=`. */
export default async function PrototipoPainelV2({ searchParams }: PageProps<"/prototipo/painel-v2">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const aba = q.aba === "artista" || q.aba === "playlister" ? q.aba : "ouvinte";
  return (
    <Tela>
      <PainelV2Prototipo key={aba} abaInicial={aba} />
    </Tela>
  );
}
