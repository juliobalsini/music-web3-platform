import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoFaixa } from "@/components/botao-faixa";
import { Capa } from "@/components/capa";
import { MenuDono } from "@/components/menu-dono";
import { Tela } from "@/components/ui";
import { isUuid } from "@/lib/playlists/rules";
import { metaCompartilhavel } from "@/lib/compartilhar/meta";
import { cartaoDaFaixa } from "@/lib/compartilhar/cartao";
import { imagemOg } from "@/lib/compartilhar/og-servidor";
import { carregarRadio } from "@/lib/radio/queries";

/** Pré-visualização (WhatsApp, redes): título, artista e o cartão player da faixa (ou /og.jpg), 1200x630. */
export async function generateMetadata({ params }: Pick<PageProps<"/faixa/[id]">, "params">): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return {};
  const [radio, imagem] = await Promise.all([carregarRadio(), imagemOg("faixa", id)]);
  const faixa = radio.faixas.find((f) => f.id === id);
  if (!faixa) return {};
  return metaCompartilhavel({ titulo: `${faixa.title} · ${faixa.artistName}`, caminho: `/faixa/${id}`, descricao: "Ouça na radioOn", tipo: "music.song", imagem });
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
        <BotaoCompartilhar caminho={`/faixa/${faixa.id}`} texto={`${faixa.title} — ${faixa.artistName} na radioOn`} cartao={cartaoDaFaixa(faixa)} arquivo={`radioon-${faixa.id}.jpg`} />
        <MenuDono tipo="faixa" id={faixa.id} titulo={faixa.title} donoId={faixa.artistId} cartaoOg="faixa" />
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
