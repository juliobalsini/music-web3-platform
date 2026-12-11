import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BotaoAlbum } from "@/components/botao-album";
import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { RegistrarVisita } from "@/components/registrar-visita";
import { Capa } from "@/components/capa";
import { ListaFaixas } from "@/components/lista-faixas";
import { MenuDono } from "@/components/menu-dono";
import { Tela } from "@/components/ui";
import { isUuid } from "@/lib/playlists/rules";
import { metaCompartilhavel } from "@/lib/compartilhar/meta";
import { imagemOg } from "@/lib/compartilhar/og-servidor";
import { carregarRadio } from "@/lib/radio/queries";

export async function generateMetadata({ params }: Pick<PageProps<"/album/[id]">, "params">): Promise<Metadata> {
  const { id } = await params;
  const base: Metadata = { title: "Álbum · radioOn" };
  if (!isUuid(id)) return base;
  const [radio, imagem] = await Promise.all([carregarRadio(), imagemOg("album", id)]);
  const album = radio.albuns.find((a) => a.id === id);
  if (!album) return base;
  return metaCompartilhavel({ titulo: `${album.title} · ${album.artistName}`, caminho: `/album/${id}`, tipo: "music.album", imagem });
}

async function Conteudo({ params }: Pick<PageProps<"/album/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const album = (await carregarRadio()).albuns.find((a) => a.id === id);
  if (!album) notFound();
  const primeira = album.faixas[0];
  return (
    <>
      <RegistrarVisita tipo="album" id={album.id} titulo={album.title} sub={`${album.kind === "ep" ? "EP" : "Álbum"} · ${album.artistName}`} capaId={primeira.id} temCapa={primeira.hasCover} />
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-1 self-end">
          <BotaoCompartilhar caminho={`/album/${album.id}`} texto={`${album.title} — ${album.artistName} na radioOn`} />
          <MenuDono tipo="album" id={album.id} titulo={album.title} donoId={album.artistId} cartaoOg="album" />
        </div>
        <Capa id={primeira.id} title={album.title} hasCover={primeira.hasCover} className="size-56 !rounded-xl" />
        <div>
          <h1 className="text-2xl font-bold text-balance">{album.title}</h1>
          <p className="text-tinta/70">
            {album.kind === "ep" ? "EP" : "Álbum"} ·{" "}
            <Link href={`/perfil/${album.artistId}`} className="underline underline-offset-2">{album.artistName}</Link>
          </p>
        </div>
        <BotaoAlbum faixas={album.faixas} />
      </div>
      <ListaFaixas rotulo={`Faixas de ${album.title}`} faixas={album.faixas} numerar />
    </>
  );
}

export default function AlbumPage({ params }: PageProps<"/album/[id]">) {
  return (
    <Tela>
      <Suspense>
        <Conteudo params={params} />
      </Suspense>
    </Tela>
  );
}
