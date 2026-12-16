import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PerfilV2Prototipo } from "@/components/perfil-v2-prototipo";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";

export const metadata: Metadata = { title: "Protótipo · Perfil v2", robots: { index: false, follow: false } };

/**
 * Checkpoint de design do Perfil v2 (#405, fatia 1): só fora de produção (prévia, E2E, local), com dados de
 * demonstração. `?ver=dono` mostra a edição no próprio perfil; `?aba=ouvinte|artista|playlister` abre a aba.
 */
export default async function PrototipoPerfilV2({ searchParams }: PageProps<"/prototipo/perfil-v2">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const aba = q.aba === "ouvinte" || q.aba === "playlister" ? q.aba : "artista";
  return (
    <Tela>
      <PerfilV2Prototipo key={`${q.ver}-${aba}`} dono={q.ver === "dono"} abaInicial={aba} />
    </Tela>
  );
}
