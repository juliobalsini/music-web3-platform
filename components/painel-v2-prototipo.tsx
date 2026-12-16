"use client";

import {
  CameraIcon as Camera,
  CheckIcon as Check,
  LinkSimpleIcon as LinkIcon,
  MusicNotesPlusIcon as Faixa,
  PlusIcon as Mais,
  QuotesIcon as Frase,
  type Icon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";

import { CapaArte } from "@/components/capa";
import { AneisKpi, AnelProgresso, ColunasPorDia, GraficoCircular } from "@/components/ds";
import { Abas, Prateleira, Trilho } from "@/components/ds/interativos";
import { FOTO_MARE, LinhaPessoas, type Pessoa } from "@/components/perfil-v2-prototipo";

/**
 * Protótipo dos painéis do dono v2 (#406, fatia 1 = checkpoint de design): leitura estatística visual por papel, sem
 * metas, pontos nem caixas de explicação. Só dados de demonstração. Depois do "aprovado" do Julio, os blocos vão para
 * `/minha-radio` com dados reais.
 */

type Aba = "ouvinte" | "artista" | "playlister";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "ouvinte", rotulo: "Ouvinte" },
  { id: "artista", rotulo: "Artista" },
  { id: "playlister", rotulo: "Playlister" },
];

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const porDia = (v: number[]) => v.map((valor, i) => ({ rotulo: DIAS[i], valor }));

/** Bloco com título curto; o número ou o gráfico fala sozinho. */
function Bloco({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-lg font-bold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

/** Número grande com rótulo pequeno embaixo (sem caixa). */
function Numero({ valor, rotulo, variacao }: { valor: string; rotulo: string; variacao?: number }) {
  return (
    <p className="flex flex-col">
      <span className="text-4xl font-black tracking-tight tabular-nums">{valor}</span>
      <span className="text-sm text-[var(--ds-texto-2)]">
        {rotulo}
        {variacao !== undefined && (
          <span className={`ml-1.5 font-semibold tabular-nums ${variacao >= 0 ? "text-[var(--ds-ok)]" : ""}`}>
            <span aria-hidden="true">{variacao >= 0 ? "▲" : "▼"}</span> {Math.abs(variacao)}%
            <span className="sr-only"> {variacao >= 0 ? "a mais" : "a menos"} que na semana anterior</span>
          </span>
        )}
      </span>
    </p>
  );
}

const CORES = ["var(--ds-destaque)", "var(--ds-ok)", "var(--ds-erro)", "var(--ds-texto-2)"];

/** Barra única dividida em % (origem das escutas), com legenda em texto (nunca só cor). */
function BarraOrigem({ dados, rotulo }: { dados: { rotulo: string; pct: number }[]; rotulo: string }) {
  return (
    <figure aria-label={rotulo} className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-full">
        {dados.map((d, i) => (
          <span key={d.rotulo} className="ds-barra h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${d.pct}%`, background: CORES[i % CORES.length] }} />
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

/** Linha de capas com um número sobre a capa (escutas, % que fica até o fim…). */
function CapasComNumero({ titulo, itens, extra }: { titulo: string; itens: { titulo: string; numero: string }[]; extra?: ReactNode }) {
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
        {extra}
      </Trilho>
    </Prateleira>
  );
}

/** Capa grande do destaque (faixa top, playlist em alta) com o número ao lado. */
function Destaque({ titulo, rotulo, numero, apoio }: { titulo: string; rotulo: string; numero: string; apoio: string }) {
  return (
    <section aria-label={rotulo} className="flex items-center gap-4">
      <CapaArte title={titulo} className="size-28 rounded-2xl" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-brand">{rotulo}</p>
        <p className="truncate text-xl font-bold">{titulo}</p>
        <p className="text-3xl font-black tabular-nums">{numero}</p>
        <p className="text-sm text-[var(--ds-texto-2)]">{apoio}</p>
      </div>
    </section>
  );
}

const ARTISTAS_OUVIDOS: Pessoa[] = [
  { nome: "Maré Alta", foto: FOTO_MARE, apoio: "34%" },
  { nome: "Duo Vitrola", apoio: "21%" },
  { nome: "Nina Farol", apoio: "15%" },
  { nome: "Quarto Azul", apoio: "11%" },
  { nome: "Lume", apoio: "6%" },
];
const FAS: Pessoa[] = [{ nome: "Clara Sintonia" }, { nome: "Rafa M." }, { nome: "Jô Prates" }, { nome: "Ana Lu" }, { nome: "Téo" }];
const DESCOBERTOS: Pessoa[] = [
  { nome: "Nina Farol", apoio: "+48" },
  { nome: "Quarto Azul", apoio: "+31" },
  { nome: "Seu Bento", apoio: "+17" },
  { nome: "Lume", apoio: "+9" },
];

/** O que falta no perfil: ícone que leva direto à ação; o nome vai no rótulo acessível. */
const PERFIL: { Icone: Icon; rotulo: string; href: string; feito: boolean }[] = [
  { Icone: Camera, rotulo: "Foto", href: "/ajustes", feito: true },
  { Icone: Frase, rotulo: "Frase", href: "/ajustes", feito: true },
  { Icone: LinkIcon, rotulo: "Link", href: "/ajustes", feito: false },
  { Icone: Faixa, rotulo: "2ª faixa", href: "/enviar", feito: false },
  { Icone: Mais, rotulo: "Story", href: "/stories/novo", feito: true },
];

function PerfilCompleto() {
  const feitos = PERFIL.filter((p) => p.feito).length;
  const frac = feitos / PERFIL.length;
  return (
    <section aria-label="Perfil completo" className="flex items-center justify-between gap-3">
      <AnelProgresso valor={frac} tamanho={72} espessura={8} rotulo={`Perfil ${Math.round(frac * 100)}% completo`}>
        <span className="text-base">{Math.round(frac * 100)}%</span>
      </AnelProgresso>
      <ul className="flex gap-1.5">
        {PERFIL.map(({ Icone, rotulo, href, feito }) => (
          <li key={rotulo}>
            {feito ? (
              <span aria-label={`${rotulo}: feito`} role="img" className="relative flex size-9 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto-2)]">
                <Icone aria-hidden="true" className="size-5" />
                <Check aria-hidden="true" weight="bold" className="absolute -right-0.5 -bottom-0.5 size-4 rounded-full bg-[var(--ds-ok)] p-0.5 text-[var(--ds-bg)]" />
              </span>
            ) : (
              <Link href={href} aria-label={`Adicionar ${rotulo.toLowerCase()}`} className="foco-claro flex size-11 items-center justify-center rounded-full border-2 border-dashed border-[var(--ds-destaque)] text-brand hover:bg-[var(--ds-surface)]">
                <Icone aria-hidden="true" className="size-5" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Ouvinte() {
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <Numero valor="12h40" rotulo="ouvidas na semana" variacao={18} />
        <Numero valor="146" rotulo="faixas" />
      </div>
      <Bloco titulo="Minutos por dia">
        <ColunasPorDia rotulo="Minutos por dia" dados={porDia([84, 102, 65, 140, 121, 188, 60])} />
      </Bloco>
      <Bloco titulo="Gêneros">
        <GraficoCircular rotulo="Gêneros que você ouve" dados={[{ rotulo: "MPB", valor: 41 }, { rotulo: "Indie", valor: 27 }, { rotulo: "Jazz", valor: 19 }, { rotulo: "Folk", valor: 13 }]} />
      </Bloco>
      <LinhaPessoas titulo="Artistas mais ouvidos" pessoas={ARTISTAS_OUVIDOS} />
      <Bloco titulo="De onde vem o que você ouve">
        <BarraOrigem rotulo="De onde vem o que você ouve" dados={[{ rotulo: "Rádio", pct: 46 }, { rotulo: "Playlists", pct: 31 }, { rotulo: "Busca", pct: 14 }, { rotulo: "Stories", pct: 9 }]} />
      </Bloco>
      <CapasComNumero titulo="Faixas da semana" itens={[{ titulo: "Faróis", numero: "23×" }, { titulo: "Vitrola azul", numero: "17×" }, { titulo: "Porto sem pressa", numero: "12×" }, { titulo: "Sinal âmbar", numero: "9×" }]} />
      <Bloco titulo="Seus stories">
        <div className="flex gap-8">
          <Numero valor="318" rotulo="visualizações" />
          <Numero valor="42" rotulo="respostas da enquete" />
        </div>
      </Bloco>
    </>
  );
}

function Artista() {
  return (
    <>
      <PerfilCompleto />
      <AneisKpi
        rotulo="Números da semana"
        itens={[
          { rotulo: "Ouvintes", valor: "1,2 mil", fracao: 0.72, variacao: 24, aria: "1,2 mil ouvintes, 24% a mais que na semana anterior" },
          { rotulo: "Reproduções", valor: "3,8 mil", fracao: 0.64, variacao: 11, aria: "3,8 mil reproduções, 11% a mais que na semana anterior" },
        ]}
      />
      <Destaque titulo="Madrugada no Convés" rotulo="Faixa top" numero="1.904" apoio="reproduções na semana" />
      <Bloco titulo="De onde vêm os ouvintes">
        <BarraOrigem rotulo="De onde vêm os ouvintes" dados={[{ rotulo: "Rádio", pct: 52 }, { rotulo: "Playlists", pct: 27 }, { rotulo: "Link", pct: 13 }, { rotulo: "Stories", pct: 8 }]} />
      </Bloco>
      <LinhaPessoas titulo="Fãs" pessoas={FAS} />
      <Bloco titulo="Evolução da semana">
        <ColunasPorDia rotulo="Reproduções por dia" dados={porDia([310, 402, 388, 520, 610, 904, 700])} />
      </Bloco>
    </>
  );
}

function Playlister() {
  return (
    <>
      <AneisKpi
        rotulo="Números da semana"
        itens={[
          { rotulo: "Escutas geradas", valor: "2,4 mil", fracao: 0.68, variacao: 15, aria: "2,4 mil escutas geradas, 15% a mais que na semana anterior" },
          { rotulo: "Salvamentos", valor: "186", fracao: 0.46, variacao: 32, aria: "186 salvamentos, 32% a mais que na semana anterior" },
        ]}
      />
      <Destaque titulo="Noite em Recife" rotulo="Em alta" numero="+64%" apoio="escutas nesta semana" />
      <Bloco titulo="Crescimento semanal">
        <ColunasPorDia rotulo="Escutas por dia" dados={porDia([220, 260, 240, 330, 410, 520, 430])} />
      </Bloco>
      <LinhaPessoas titulo="Artistas que você ajudou a descobrir" pessoas={DESCOBERTOS} />
      <CapasComNumero
        titulo="Faixas que seguram o ouvinte"
        itens={[{ titulo: "Faróis", numero: "92%" }, { titulo: "Fio de prata", numero: "88%" }, { titulo: "Maré de domingo", numero: "81%" }, { titulo: "Ponte aérea", numero: "74%" }]}
      />
      <CapasComNumero
        titulo="Suas playlists"
        itens={[{ titulo: "Noite em Recife", numero: "1,1 mil" }, { titulo: "Café com chuva", numero: "720" }, { titulo: "Estrada de terra", numero: "410" }]}
        extra={
          <li className="snap-start">
            <Link href="/playlist/nova" aria-label="Nova playlist" className="foco-claro flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[var(--ds-destaque)] font-semibold text-brand hover:bg-[var(--ds-surface)]">
              <Mais aria-hidden="true" weight="bold" className="size-8" />
              Nova
            </Link>
          </li>
        }
      />
    </>
  );
}

export function PainelV2Prototipo({ abaInicial }: { abaInicial: Aba }) {
  const [aba, setAba] = useState<Aba>(abaInicial);
  return (
    <>
      <h1 className="text-2xl font-bold">Seus números</h1>
      <Abas rotulo="Painel por papel" valor={aba} aoMudar={setAba} opcoes={ABAS} />
      <div data-testid={`painel-${aba}`} className="flex flex-col gap-8">
        {aba === "ouvinte" ? <Ouvinte /> : aba === "artista" ? <Artista /> : <Playlister />}
      </div>
    </>
  );
}
