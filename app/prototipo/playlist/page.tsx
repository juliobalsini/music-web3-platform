import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditorPlaylistV2, type TrilhoSugestao } from "@/components/editor-playlist-v2";
import { Tela } from "@/components/ui";
import { ehProducao } from "@/lib/ambiente";
import { carregarRadio } from "@/lib/radio/queries";

export const metadata: Metadata = { title: "Protótipo · Editor de playlist", robots: { index: false, follow: false } };

const ESTADOS = { vazia: 0, tres: 3, pronta: 5 } as const;

/**
 * Checkpoint de design do editor de playlist v2 (#442, fatia 1): só fora de produção, estado local, sem gravar.
 * `?estado=vazia|tres|pronta` escolhe o ponto de partida.
 */
export default async function PrototipoPlaylist({ searchParams }: PageProps<"/prototipo/playlist">) {
  if (ehProducao()) notFound();
  const { estado } = await searchParams;
  const radio = await carregarRadio();
  const n = ESTADOS[(typeof estado === "string" ? estado : "vazia") as keyof typeof ESTADOS] ?? 0;
  const porId = new Map(radio.faixas.map((f) => [f.id, f]));
  const doTema = radio.hub.tema.faixas.flatMap((id) => porId.get(id) ?? []);
  const inicial = radio.faixas.slice(0, n);
  // Protótipo: sem conta, "Que você curtiu" usa o catálogo demo ao contrário; os trilhos completam com o resto do catálogo.
  const fora = radio.faixas.filter((f) => !inicial.includes(f));
  const completar = (base: typeof radio.faixas) => [...new Set([...base, ...fora, ...radio.faixas])].slice(0, 10);
  const trilhos: TrilhoSugestao[] = [
    { id: "tema", titulo: `Tema da semana · ${radio.hub.tema.atual.titulo}`, faixas: completar(doTema.filter((f) => !inicial.includes(f))) },
    { id: "curtiu", titulo: "Que você curtiu", faixas: completar([...fora].reverse()) },
    { id: "alta", titulo: "Em alta", faixas: completar(radio.emAlta.map((i) => i.faixa)) },
  ].filter((t) => t.faixas.length > 0);
  return (
    <Tela>
      <h1 className="sr-only">Nova playlist (protótipo)</h1>
      <EditorPlaylistV2 inicial={inicial} catalogo={radio.faixas} trilhos={trilhos} />
    </Tela>
  );
}
