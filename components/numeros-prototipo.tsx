"use client";

import { useState, type ReactNode } from "react";

import { CapaArte } from "@/components/capa";
import { AneisKpi, ColunasPorDia, GraficoCircular } from "@/components/ds";
import { Abas, Prateleira, Trilho } from "@/components/ds/interativos";
import { LinhaPessoas } from "@/components/perfil-linhas";
import type { PessoaLinha } from "@/lib/perfil/publico";

/**
 * Protótipo do "Seus números" (#428, fatia 1 = checkpoint de design): só estatística. Único controle no topo: 7 dias /
 * 30 dias. Abas só dos papéis conquistados, cada uma com função própria e sem repetir: Ouvinte = o que você ouve;
 * Artista = quem te ouve; Playlister = o que suas playlists geram. Nenhum bloco de gestão. Só dados de demonstração.
 */

export type AbaNumeros = "ouvinte" | "artista" | "playlister";
export type Periodo = "7" | "30";

const ABAS: { id: AbaNumeros; rotulo: string }[] = [
  { id: "ouvinte", rotulo: "Ouvinte" },
  { id: "artista", rotulo: "Artista" },
  { id: "playlister", rotulo: "Playlister" },
];
const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: "7", rotulo: "7 dias" },
  { id: "30", rotulo: "30 dias" },
];

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const SEMANAS = ["18/11", "25/11", "2/12", "9/12", "16/12"];
/** 7 dias: uma coluna por dia; 30 dias: uma por semana (cabe em 360 px sem apertar). */
const colunas = (periodo: Periodo, dias: number[], semanas: number[]) =>
  periodo === "7" ? dias.map((valor, i) => ({ rotulo: DIAS[i], valor })) : semanas.map((valor, i) => ({ rotulo: SEMANAS[i], valor }));

const p = (nome: string, apoio?: string, foto: string | null = null): PessoaLinha => ({ id: `demo-${nome}`, nome, foto, apoio });

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

function Numero({ valor, rotulo, variacao }: { valor: string; rotulo: string; variacao?: number }) {
  return (
    <p className="flex flex-col">
      <span className="text-4xl font-black tracking-tight tabular-nums">{valor}</span>
      <span className="text-sm text-[var(--ds-texto-2)]">
        {rotulo}
        {variacao !== undefined && (
          <span className={`ml-1.5 font-semibold tabular-nums ${variacao >= 0 ? "text-[var(--ds-ok)]" : ""}`}>
            <span aria-hidden="true">{variacao >= 0 ? "▲" : "▼"}</span> {Math.abs(variacao)}%
            <span className="sr-only"> {variacao >= 0 ? "a mais" : "a menos"} que no período anterior</span>
          </span>
        )}
      </span>
    </p>
  );
}

const CORES = ["var(--ds-destaque)", "var(--ds-ok)", "var(--ds-erro)", "var(--ds-texto-2)"];

/** Barra única dividida em % com legenda em texto (nunca só cor). */
function BarraOrigem({ dados, rotulo }: { dados: { rotulo: string; pct: number }[]; rotulo: string }) {
  return (
    <figure aria-label={rotulo} className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        {dados.map((d, i) => (
          <span key={d.rotulo} className="ds-barra h-full" style={{ width: `${d.pct}%`, background: CORES[i % CORES.length] }} />
        ))}
      </div>
      <figcaption>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {dados.map((d, i) => (
            <li key={d.rotulo} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: CORES[i % CORES.length] }} />
              <span className="truncate text-[var(--ds-texto-2)]">{d.rotulo}</span>
              <span className="ml-auto font-bold tabular-nums">{d.pct}%</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/** Capas com um número sobre a capa (N×, escutas, % que fica até o fim). */
function CapasComNumero({ titulo, itens }: { titulo: string; itens: { titulo: string; numero: string }[] }) {
  return (
    <Prateleira titulo={titulo} total={itens.length}>
      <Trilho visiveis={2.6}>
        {itens.map((c) => (
          <li key={c.titulo} className="snap-start">
            <span className="relative block">
              <CapaArte title={c.titulo} className="aspect-square h-auto w-full rounded-xl" />
              <span className="absolute bottom-1.5 left-2 text-2xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgb(0_0_0/0.6)] tabular-nums">{c.numero}</span>
            </span>
            <span className="mt-1.5 block truncate text-sm font-semibold">{c.titulo}</span>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

function Destaque({ titulo, rotulo, numero, apoio }: { titulo: string; rotulo: string; numero: string; apoio: string }) {
  return (
    <section aria-label={rotulo} className="flex items-center gap-4">
      <CapaArte title={titulo} className="size-28 rounded-2xl" />
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-brand">{rotulo}</h2>
        <p className="truncate text-xl font-bold">{titulo}</p>
        <p className="text-3xl font-black tabular-nums">{numero}</p>
        <p className="text-sm text-[var(--ds-texto-2)]">{apoio}</p>
      </div>
    </section>
  );
}

function Ouvinte({ periodo }: { periodo: Periodo }) {
  const m = periodo === "7";
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <Numero valor={m ? "12h40" : "51h"} rotulo="ouvidas" variacao={m ? 18 : 9} />
        <Numero valor={m ? "146" : "512"} rotulo="faixas diferentes" />
      </div>
      <Bloco titulo={m ? "Minutos por dia" : "Horas por semana"}>
        <ColunasPorDia rotulo={m ? "Minutos por dia" : "Horas por semana"} dados={colunas(periodo, [84, 102, 65, 140, 121, 188, 60], [9, 11, 10, 13, 8])} />
      </Bloco>
      <Bloco titulo="Gêneros">
        <GraficoCircular rotulo="Gêneros que você ouve" dados={[{ rotulo: "MPB", valor: 41 }, { rotulo: "Indie", valor: 27 }, { rotulo: "Jazz", valor: 19 }, { rotulo: "Folk", valor: 13 }]} />
      </Bloco>
      <LinhaPessoas titulo="Artistas mais ouvidos" pessoas={[p("Maré Alta", "34%", "/demo/artista-mare.svg"), p("Duo Vitrola", "21%"), p("Nina Farol", "15%"), p("Quarto Azul", "11%")]} />
      <Bloco titulo="De onde vem o que você ouve">
        <BarraOrigem rotulo="De onde vem o que você ouve" dados={[{ rotulo: "Rádio", pct: 46 }, { rotulo: "Playlists", pct: 31 }, { rotulo: "Busca", pct: 14 }, { rotulo: "Stories", pct: 9 }]} />
      </Bloco>
      <CapasComNumero titulo="Faixas que mais tocou" itens={[{ titulo: "Faróis", numero: m ? "23×" : "61×" }, { titulo: "Vitrola azul", numero: m ? "17×" : "40×" }, { titulo: "Porto sem pressa", numero: m ? "12×" : "33×" }]} />
    </>
  );
}

function Artista({ periodo }: { periodo: Periodo }) {
  const m = periodo === "7";
  return (
    <>
      <AneisKpi
        rotulo="Quem te ouve"
        itens={[
          { rotulo: "Ouvintes", valor: m ? "1,2 mil" : "4,1 mil", fracao: 0.72, variacao: m ? 24 : 12, aria: "Ouvintes no período" },
          { rotulo: "Reproduções", valor: m ? "3,8 mil" : "14 mil", fracao: 0.64, variacao: m ? 11 : 6, aria: "Reproduções no período" },
        ]}
      />
      <Destaque titulo="Madrugada no Convés" rotulo="Faixa top" numero={m ? "1.904" : "6.820"} apoio="reproduções" />
      <Bloco titulo="De onde vêm os ouvintes">
        <BarraOrigem rotulo="De onde vêm os ouvintes" dados={[{ rotulo: "Rádio", pct: 52 }, { rotulo: "Playlists", pct: 27 }, { rotulo: "Link", pct: 13 }, { rotulo: "Stories", pct: 8 }]} />
      </Bloco>
      <LinhaPessoas titulo="Fãs que mais ouviram" pessoas={[p("Clara Sintonia", "41×"), p("Rafa M.", "33×"), p("Jô Prates", "28×"), p("Ana Lu", "19×")]} />
      <Bloco titulo={m ? "Reproduções por dia" : "Reproduções por semana"}>
        <ColunasPorDia rotulo={m ? "Reproduções por dia" : "Reproduções por semana"} dados={colunas(periodo, [310, 402, 388, 520, 610, 904, 700], [2100, 2600, 2900, 3400, 3800])} />
      </Bloco>
      <Bloco titulo="Seus stories">
        <div className="flex gap-8">
          <Numero valor={m ? "318" : "1.240"} rotulo="visualizações" />
          <Numero valor={m ? "42" : "156"} rotulo="votos na enquete" />
        </div>
      </Bloco>
    </>
  );
}

function Playlister({ periodo }: { periodo: Periodo }) {
  const m = periodo === "7";
  return (
    <>
      <AneisKpi
        rotulo="O que suas playlists geram"
        itens={[
          { rotulo: "Escutas geradas", valor: m ? "2,4 mil" : "9,6 mil", fracao: 0.68, variacao: m ? 15 : 8, aria: "Escutas geradas no período" },
          { rotulo: "Salvamentos", valor: m ? "186" : "640", fracao: 0.46, variacao: m ? 32 : 20, aria: "Salvamentos no período" },
        ]}
      />
      <Destaque titulo="Noite em Recife" rotulo="Em alta" numero="+64%" apoio="escutas no período" />
      <Bloco titulo={m ? "Escutas por dia" : "Escutas por semana"}>
        <ColunasPorDia rotulo={m ? "Escutas por dia" : "Escutas por semana"} dados={colunas(periodo, [220, 260, 240, 330, 410, 520, 430], [1500, 1700, 1900, 2200, 2300])} />
      </Bloco>
      <CapasComNumero titulo="Escutas por playlist" itens={[{ titulo: "Noite em Recife", numero: "1,1 mil" }, { titulo: "Café com chuva", numero: "720" }, { titulo: "Estrada de terra", numero: "410" }]} />
      <CapasComNumero titulo="Faixas que seguram o ouvinte" itens={[{ titulo: "Faróis", numero: "92%" }, { titulo: "Fio de prata", numero: "88%" }, { titulo: "Maré de domingo", numero: "81%" }]} />
      <LinhaPessoas titulo="Artistas que você ajudou a descobrir" pessoas={[p("Nina Farol", "+48"), p("Quarto Azul", "+31"), p("Seu Bento", "+17"), p("Lume", "+9")]} />
    </>
  );
}

export function NumerosPrototipo({ abaInicial, periodoInicial }: { abaInicial: AbaNumeros; periodoInicial: Periodo }) {
  const [aba, setAba] = useState(abaInicial);
  const [periodo, setPeriodo] = useState(periodoInicial);
  return (
    <>
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold whitespace-nowrap">Seus números</h1>
        <div className="ml-auto w-40 shrink-0" data-testid="periodo">
          <Abas rotulo="Período" valor={periodo} aoMudar={setPeriodo} opcoes={PERIODOS} />
        </div>
      </div>
      <Abas rotulo="Papel" valor={aba} aoMudar={setAba} opcoes={ABAS} />
      <div data-testid={`numeros-${aba}`} className="flex flex-col gap-8">
        {aba === "ouvinte" ? <Ouvinte periodo={periodo} /> : aba === "artista" ? <Artista periodo={periodo} /> : <Playlister periodo={periodo} />}
      </div>
    </>
  );
}
