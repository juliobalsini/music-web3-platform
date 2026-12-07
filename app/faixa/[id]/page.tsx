import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoFaixa } from "@/components/botao-faixa";
import { Capa } from "@/components/capa";
import { MenuDono } from "@/components/menu-dono";
import { Tela } from "@/components/ui";
import { isUuid } from "@/lib/playlists/rules";
import { carregarRadio } from "@/lib/radio/queries";

/** Pré-visualização (WhatsApp, redes): título, artista e imagem estática /og.png (1200x630). */
export async function generateMetadata({ params }: Pick<PageProps<"/faixa/[id]">, "params">): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return {};
  const faixa = (await carregarRadio()).faixas.find((f) => f.id === id);
  if (!faixa) return {};
  const titulo = `${faixa.title} · ${faixa.artistName}`;
  const imagem = { url: "/og.png", width: 1200, height: 630, alt: titulo };
  return {
    title: `${titulo} · radioOn`,
    description: "Ouça na radioOn: música independente, sem cadastro.",
    openGraph: { title: titulo, description: "Ouça na radioOn", type: "music.song", url: `/faixa/${id}`, siteName: "radioOn", images: [imagem] },
    twitter: { card: "summary_large_image", title: titulo, images: [imagem.url] },
  };
}

// Página de compartilhamento: capa, título, artista e play.
async function Conteudo({ params, searchParams }: Pick<PageProps<"/faixa/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  // Link vindo do Player On (?de=radio): play em destaque, sem autoplay forçado.
  const destaque = (await searchParams).de === "radio";
  if (!isUuid(id)) notFound();
  const radio = await carregarRadio();
  const faixa = radio.faixas.find((f) => f.id === id);
  if (!faixa) notFound();
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="flex items-center gap-1 self-end">
        <BotaoCompartilhar caminho={`/faixa/${faixa.id}`} texto={`${faixa.title} — ${faixa.artistName} na radioOn`} cartaoUrl={`/api/tracks/${faixa.id}/og`} arquivo={`radioon-${faixa.id}.png`} />
        <MenuDono tipo="faixa" id={faixa.id} titulo={faixa.title} donoId={faixa.artistId} />
      </div>
      <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-60" />
      <div>
        <h1 className="text-2xl font-bold text-balance">{faixa.title}</h1>
        <p className="text-tinta/70">{faixa.artistName}</p>
      </div>
      <div data-testid={destaque ? "play-destaque" : undefined} className={destaque ? "rounded-full p-2 ring-2 ring-brand/60" : undefined}>
        <BotaoFaixa faixa={faixa} />
      </div>
      <p className="text-sm text-tinta/70">{destaque ? "Tocando agora na radioOn. Toque para ouvir." : "Ouça 30s e ganhe pontos."}</p>
    </div>
  );
}

export default function FaixaPage({ params, searchParams }: PageProps<"/faixa/[id]">) {
  return (
    <Tela>
      <Suspense>
        <Conteudo params={params} searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}
