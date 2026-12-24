"use client";

import { useMemo, useRef, useState } from "react";

import { CarrosselPlaylists } from "@/components/vitrine-playlists";
import { playlistsEmDestaque } from "@/lib/playlists/vitrine";
import { CartaoNoAr } from "@/components/cartao-no-ar";
import { CarrosselFaixas } from "@/components/carrossel-faixas";
import type { FaixaDoStory } from "@/lib/stories/viewer";
import { ContinueOuvindo } from "@/components/continue-ouvindo";
import { AvisoInstalar } from "@/components/instalar-app";
import { LinhaStories } from "@/components/faixa-stories";
import { ListaFaixas } from "@/components/lista-faixas";
import { ListaArtistas, SelecaoRadioOn } from "@/components/home-prateleiras";
import { EstadoVazio } from "@/components/secoes-radio";
import { artistasParaConhecer, prateleiraClima, selecaoRadioOn } from "@/lib/radio/home";
import { rotuloClima } from "@/lib/radio/generos";
import { ABAS, abaVizinha, direcaoDoGesto, type Aba } from "@/lib/menu";
import type { Radio } from "@/lib/radio/queries";
import type { FaixaListada } from "@/lib/radio/rules";
import type { Story } from "@/lib/stories/rules";

/**
 * Rádio no cliente: uma visão só, sem chips de filtro (#432: decidir antes do play atrapalha; a lista completa de
 * faixas, os álbuns e as playlists ficam no Explorar). A URL só guarda a aba (?aba=), atualizada sem navegar.
 */
export function RadioCliente({
  radio,
  continuarServidor,
  validos,
  stories,
  bios,
  seguidos,
  visitante,
  faixasDosStories,
  agora,
  abaInicial,
  compartilhada = null,
  storiesNoTopo = false,
}: {
  radio: Radio;
  /** Navegação v3 (#475): a linha de stories abre a Rádio, acima do Player On. */
  storiesNoTopo?: boolean;
  /** Escutas da conta (servidor), para completar o histórico local do Continue ouvindo. */
  continuarServidor: FaixaListada[];
  /** Ids de playlists, álbuns e perfis que existem (valida os atalhos locais). */
  validos: string[];
  /** Stories postados ativos (últimos 7 dias): na Home só aparecem os de quem a pessoa segue (e as boas-vindas). */
  stories: Story[];
  /** Stories de bio automáticos dos artistas. */
  bios: Story[];
  /** Ids que a pessoa segue. */
  seguidos: string[];
  /** Sem conta (ou sessão anônima). */
  visitante: boolean;
  faixasDosStories: Record<string, FaixaDoStory>;
  agora: number;
  abaInicial: Aba | null;
  /** Faixa de um link do Player On (`/?tocar=`, #404): vai para o topo do Player On com o play em destaque. */
  compartilhada?: string | null;
}) {
  const [aba, setAba] = useState<Aba>(abaInicial ?? "descobertas");
  const toque = useRef<{ x: number; y: number } | null>(null);

  const escolherAba = (a: Aba) => {
    setAba(a);
    history.replaceState(null, "", a === "descobertas" ? "/" : `/?aba=${a}`);
  };

  const clima = useMemo(() => prateleiraClima(radio.faixas, agora), [radio.faixas, agora]);
  const selecao = useMemo(() => selecaoRadioOn(radio.faixas, agora), [radio.faixas, agora]);
  const artistas = useMemo(() => artistasParaConhecer(radio.faixas), [radio.faixas]);
  // Vitrine (#338): tema da semana primeiro, depois recém-publicadas e mais salvas.
  const destaque = useMemo(
    () => playlistsEmDestaque(radio.hub.tema.marcadas, radio.todasPlaylists, radio.hub.emAlta, 1),
    [radio.hub.tema.marcadas, radio.todasPlaylists, radio.hub.emAlta],
  );
  const alta = radio.emAlta;
  const recebida = compartilhada ? radio.faixas.find((f) => f.id === compartilhada) : undefined;
  const vazio = radio.faixas.length === 0 || !radio.noAr;

  return (
    <>
      {/* A Home, uma rádio viva (Player On → listas → playlists em destaque). */}
      <div data-testid="visao-tudo" className="flex flex-col gap-5">
        {vazio ? (
          <EstadoVazio />
        ) : (
          <>
            {storiesNoTopo && (
              <LinhaStories modo="home" formato="bolinhas" titulo="" rotulo="Stories" bios={bios} postados={stories} seguidos={seguidos} visitante={visitante} faixas={faixasDosStories} agora={agora} />
            )}
            <CartaoNoAr
              faixa={recebida ?? radio.noAr!.faixa}
              fila={recebida ? [recebida, ...radio.noAr!.fila.filter((f) => f.id !== recebida.id)] : radio.noAr!.fila}
              destaque={!!recebida}
              continuo={radio.noAr!.continuo}
              atual={radio.programa.atual}
              proximo={radio.programa.proximo}
              ouvindo={radio.ouvindo}
            />
            <AvisoInstalar />
            <CarrosselFaixas
              titulo={`Agora combina com ${rotuloClima(clima.clima)}`}
              dica={clima.recentes ? "Ainda sem faixas deste clima: as mais recentes" : undefined}
              faixas={clima.faixas}
            />
            <SelecaoRadioOn lista={selecao} />
            {storiesNoTopo ? (
              bios.length === 0 && <ListaArtistas lista={artistas} />
            ) : (
              <LinhaStories modo="home" bios={bios} postados={stories} seguidos={seguidos} visitante={visitante} faixas={faixasDosStories} agora={agora} semBios={<ListaArtistas lista={artistas} />} />
            )}
            <ContinueOuvindo faixas={radio.faixas} servidor={continuarServidor} validos={validos} />
            <section
              aria-label="Faixas"
              className="flex touch-pan-y flex-col gap-1"
              onTouchStart={(e) => {
                toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                const t = toque.current;
                toque.current = null;
                if (!t) return;
                const d = direcaoDoGesto(e.changedTouches[0].clientX - t.x, e.changedTouches[0].clientY - t.y);
                if (d !== 0) escolherAba(abaVizinha(aba, d));
              }}
            >
              <div role="tablist" aria-label="Listas" className="mb-1 flex gap-1 border-b border-tinta/10">
                {ABAS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    role="tab"
                    aria-selected={aba === a.id}
                    onClick={() => escolherAba(a.id)}
                    className={`flex min-h-11 items-center px-3 text-sm font-semibold ${aba === a.id ? "border-b-2 border-brand text-brand" : "text-tinta/70 hover:text-tinta"}`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              {aba === "descobertas" && (
                <ListaFaixas
                  rotulo="Descobertas"
                  faixas={radio.descobertas}
                  numerar
                  dica={radio.descobertasCuradas ? "Pouco ouvidas, escolhidas a dedo por playlisters" : "Ainda sem curadoria: as faixas menos ouvidas"}
                />
              )}
              {aba === "alta" &&
                (alta.length > 0 ? (
                  <ListaFaixas rotulo="Em alta" dica="As mais ouvidas da semana na rádio" ranking={alta} />
                ) : (
                  <ListaFaixas rotulo="Em alta" dica="Ainda sem ranking: mais recentes" faixas={radio.novidades} numerar />
                ))}
              {aba === "novidades" && <ListaFaixas rotulo="Novidades" numerar dica="Acabaram de chegar de artistas independentes" faixas={radio.novidades} />}
            </section>
            <CarrosselPlaylists titulo="Playlists em destaque" lista={destaque} testId="playlists-destaque" />
          </>
        )}
      </div>
    </>
  );
}
