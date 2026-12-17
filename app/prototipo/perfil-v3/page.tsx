import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PerfilV3Prototipo, type VerPerfil } from "@/components/perfil-v3-prototipo";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";

export const metadata: Metadata = { title: "Protótipo · Seu perfil", robots: { index: false, follow: false } };

const VISOES: VerPerfil[] = ["visitante", "dono", "editar", "menu"];

/** Checkpoint de design do "Seu perfil" (#428, fatia 1): só fora de produção, dados de demonstração; `?ver=`. */
export default async function PrototipoPerfilV3({ searchParams }: PageProps<"/prototipo/perfil-v3">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const ver = VISOES.find((v) => v === q.ver) ?? "visitante";
  return (
    <Tela>
      <PerfilV3Prototipo key={ver} ver={ver} />
    </Tela>
  );
}
