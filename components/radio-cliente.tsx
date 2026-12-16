"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { CatalogoFaixas } from "@/components/catalogo-faixas";
import { CarrosselPlaylists } from "@/components/vitrine-playlists";
import { playlistsEmDestaque } from "@/lib/playlists/vitrine";
import { CartaoNoAr } from "@/components/cartao-no-ar";
import { CarrosselFaixas } from "@/components/carrossel-faixas";
import type { FaixaDoStory } from "@/lib/stories/viewer";
import { ContinueOuvindo } from "@/components/continue-ouvindo";
import { AvisoInstalar } from "@/components/instalar-app";
import { LinhaStories } from "@/components/faixa-stories";
import { GradeAlbuns, GradePlaylists } from "@/components/grades";
import { ListaFaixas } from "@/components/lista-faixas";
import { ListaArtistas, SelecaoRadioOn } from "@/components/home-prateleiras";
import { EstadoVazio } from "@/components/secoes-radio";
import { artistasParaConhecer, prateleiraClima, selecaoRadioOn } from "@/lib/radio/home";
import { rotuloClima } from "@/lib/radio/generos";
import { ABAS, abaVizinha, direcaoDoGesto, filtrosVisiveis, type Aba, type Filtro } from "@/lib/menu";
import type { Radio } from "@/lib/radio/queries";
import type { FaixaListada } from "@/lib/radio/rules";
import type { Story } from "@/lib/stories/rules";

const chip = "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold";

/**
 * Rádio no cliente. Cada filtro é uma visão própria (não um recorte da Home): a troca é instantânea
 * (as visões já abertas ficam montadas, só escondidas) e cada uma lembra a posição de rolagem.
 * A URL só informa o ponto de partida (?f=, ?aba=) e é atualizada sem navegar.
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
  filtroInicial,
  abaInicial,
  compartilhada = null,
}: {
  radio: Radio;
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
  filtroInicial: Filtro;
  abaInicial: Aba | null;
  /** Faixa de um link do Player On (`/?tocar=`, #404): vai para o topo do Player On com o play em destaque. */
  compartilhada?: string | null;
}) {
  // Stories saíram da Home (issue #156): ficam no Explorar e, na Home, só em "Artistas para conhecer".
  const filtros = filtrosVisiveis({ albuns: radio.albuns.length > 0, stories: false });
  const inicial: Filtro = filtros.some((f) => f.id === filtroInicial) ? filtroInicial : "tudo";
  const [filtro, setFiltro] = useState<Filtro>(inicial);
  const [abertos, setAbertos] = useState<Set<Filtro>>(() => new Set<Filtro>([inicial]));
  const [aba, setAba] = useState<Aba>(abaInicial ?? "descobertas");
  const toque = useRef<{ x: number; y: number } | null>(null);
  const rolagem = useRef<Partial<Record<Filtro, number>>>({});

  // Depois de abrir a tela, monta as outras visões em segundo plano: a primeira troca também é instantânea.
  useEffect(() => {
    const t = setTimeout(() => setAbertos(new Set(filtros.map((f) => f.id))), 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só no primeiro desenho
  }, []);

  // Restaura a rolagem da visão escolhida (a de cada filtro é independente).
  useEffect(() => {
    window.scrollTo(0, rolagem.current[filtro] ?? 0);
  }, [filtro]);

  function lembrar(f: Filtro, a: Aba) {
    const q = new URLSearchParams();
    if (f !== "tudo") q.set("f", f);
    if (a !== "descobertas") q.set("aba", a);
    history.replaceState(null, "", q.size ? `/?${q}` : "/");
  }
  const escolherFiltro = (f: Filtro) => {
    if (f === filtro) return;
    rolagem.current[filtro] = window.scrollY;
    setAbertos((s) => new Set(s).add(f));
    setFiltro(f);
    lembrar(f, aba);
  };
  const escolherAba = (a: Aba) => {
    setAba(a);
    lembrar(filtro, a);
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
  const visao = (f: Filtro) => (filtro === f ? "flex flex-col gap-5" : "hidden");
  const aberta = (f: Filtro) => abertos.has(f);

  return (
    <>
      <nav aria-label="Filtros" className="trilho topo-filtros sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 flex gap-2 overflow-x-auto px-4 py-2">
        {filtros.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => escolherFiltro(f.id)}
            aria-pressed={filtro === f.id}
            className={`${chip} ${filtro === f.id ? "bg-brand text-sobre-destaque" : "bg-tinta/10 text-tinta hover:bg-tinta/15"}`}
          >
            {f.label}
          </button>
        ))}
      </nav>

      {/* TUDO: a Home, uma rádio viva. */}
      <div data-testid="visao-tudo" className={visao("tudo")}>
        {vazio ? (
          <EstadoVazio />
        ) : (
          <>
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
            <LinhaStories modo="home" bios={bios} postados={stories} seguidos={seguidos} visitante={visitante} faixas={faixasDosStories} agora={agora} semBios={<ListaArtistas lista={artistas} />} />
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

      <div data-testid="visao-faixas" className={visao("faixas")}>
        {aberta("faixas") && <CatalogoFaixas faixas={radio.faixas} />}
      </div>
      <div data-testid="visao-playlists" className={visao("playlists")}>
        {aberta("playlists") && <GradePlaylists selecao={selecao} playlists={radio.todasPlaylists} hub={radio.hub} />}
      </div>
      {radio.albuns.length > 0 && (
        <div data-testid="visao-albuns" className={visao("albuns")}>
          {aberta("albuns") && <GradeAlbuns lista={radio.albuns} />}
        </div>
      )}
    </>
  );
}
