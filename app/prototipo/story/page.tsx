import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditorStoryV3, type TelaProto } from "@/components/editor-story-v3";
import { CENA_INICIAL, MODELOS, type Cena, type EstiloMusica, type Fundo } from "@/lib/stories/cena-v3";
import { ehProducao } from "@/lib/ambiente";
import { carregarRadio } from "@/lib/radio/queries";

export const metadata: Metadata = { title: "Protótipo · Editor de stories", robots: { index: false, follow: false } };

const TELAS: TelaProto[] = ["abertura", "arrastar", "texto", "figurinhas", "modelos"];
const FUNDOS: Fundo[] = ["gradiente", "desfocado", "marca", "foto"];

/**
 * Checkpoint de design do editor de stories v3 (#443, fatia 1): só fora de produção, estado local, sem gravar.
 * `?tela=abertura|arrastar|texto|figurinhas|modelos`, `?estilo=0..3` (música), `?fundo=…`, `?modelo=<id>`.
 */
export default async function PrototipoStory({ searchParams }: PageProps<"/prototipo/story">) {
  if (ehProducao()) notFound();
  const q = await searchParams;
  const um = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const radio = await carregarRadio();
  const faixa = radio.faixas[0];
  if (!faixa) notFound();
  const tela = TELAS.find((t) => t === um(q.tela)) ?? "abertura";
  const estilo = Math.min(3, Math.max(0, Number(um(q.estilo) ?? 0) || 0)) as EstiloMusica;
  const fundo = FUNDOS.find((f) => f === um(q.fundo)) ?? "gradiente";
  const modelo = MODELOS.find((m) => m.id === um(q.modelo))?.cena;
  let cena: Cena = modelo ?? { ...CENA_INICIAL, fundo, musica: { ...CENA_INICIAL.musica!, estilo } };
  if (tela === "texto") cena = { ...cena, textos: [...cena.textos, { t: "Novo single sexta", estilo: "forte", x: 50, y: 16, tam: 11 }] };
  if (tela === "arrastar") cena = { ...cena, musica: { ...cena.musica!, y: 58, escala: 0.9, rot: -4 } };
  return (
    <main>
      <h1 className="sr-only">Editor de stories (protótipo)</h1>
      <EditorStoryV3 faixa={faixa} tela={tela} cena={cena} />
    </main>
  );
}
