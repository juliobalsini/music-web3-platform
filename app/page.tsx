import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EsqueletoRadio } from "@/components/esqueleto-radio";
import { RadioCliente } from "@/components/radio-cliente";
import { lerFaixaCompartilhada } from "@/lib/compartilhar/link-radio";
import { destinoFiltroAntigo, lerAba } from "@/lib/menu";
import { PLATAFORMA_ID, selecaoRadioOn } from "@/lib/radio/home";
import { carregarRadio, continuarOuvindo } from "@/lib/radio/queries";
import { getSessaoAny } from "@/lib/session";
import { seguidosDe, seguidosDemo } from "@/lib/seguir/queries";
import { storiesDePlaylist } from "@/lib/stories/playlist";
import { MIN_FAIXAS_PUBLICAR } from "@/lib/playlists/rules";
import { carregarBios } from "@/lib/stories/bio-queries";
import { faixasDosStories as mapaFaixas } from "@/lib/stories/faixas";
import { carregarStories } from "@/lib/stories/queries";
import { storiesAtivos } from "@/lib/stories/rules";

async function Conteudo({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Duas etapas (#354): catálogo, stories e sessão juntos; depois o que depende das faixas ou da sessão.
  const [sp, radio, todosStories, sessao] = await Promise.all([
    searchParams,
    carregarRadio(),
    carregarStories().catch(() => []),
    getSessaoAny().catch(() => null),
  ]);
  const agora = new Date().getTime();
  const stories = storiesAtivos(todosStories, agora);
  // "Continue ouvindo" só existe para quem tem histórico (conta ou visitante com sessão).
  const visitante = !sessao || sessao.anonimo;
  const [biosFaixas, reais, continuar, demo] = await Promise.all([
    carregarBios(radio.faixas),
    sessao && !sessao.anonimo ? seguidosDe(sessao.supabase, sessao.userId).catch(() => [] as string[]) : ([] as string[]),
    sessao ? continuarOuvindo(sessao.userId, radio.faixas).catch(() => []) : [],
    seguidosDemo(),
  ]);
  const bios = [...biosFaixas, ...storiesDePlaylist(radio.todasPlaylists, agora, MIN_FAIXAS_PUBLICAR)];
  const faixasDosStories = mapaFaixas(radio.faixas, [...stories, ...bios]);
  const seguidos = [...new Set([...reais, ...demo])];

  // Ids que existem (playlists, seleção, álbuns, perfis): validam os atalhos locais do "Continue ouvindo".
  const validos = [
    ...radio.todasPlaylists.map((p) => p.id),
    ...selecaoRadioOn(radio.faixas, agora).map((s) => s.id),
    ...radio.albuns.map((a) => a.id),
    ...radio.faixas.map((f) => f.artistId),
    ...radio.todasPlaylists.map((p) => p.curatorId),
    PLATAFORMA_ID,
  ];

  return (
    <>
      <RadioCliente radio={radio} continuarServidor={continuar} validos={validos} stories={stories} bios={bios} seguidos={seguidos} visitante={visitante} faixasDosStories={faixasDosStories} agora={agora} abaInicial={lerAba(sp.aba)} compartilhada={lerFaixaCompartilhada(sp.tocar)} />
    </>
  );
}

export default async function Radio({ searchParams }: PageProps<"/">) {
  // Chips da Rádio saíram (#432): links antigos com ?f= vão para o Explorar (307 antes do streaming).
  const destino = destinoFiltroAntigo((await searchParams).f);
  if (destino) redirect(destino);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4">
      <h1 className="sr-only">radioOn · Rádio</h1>
      <Suspense fallback={<EsqueletoRadio />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
