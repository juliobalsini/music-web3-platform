"use client";

import { XIcon } from "@phosphor-icons/react";
import type { CSSProperties, ReactNode } from "react";

import { DesenhoInterativo } from "@/components/figurinhas/interativas";
import {
  CartaoMusica,
  FigurinhaAoVivo,
  FigurinhaContagem,
  FigurinhaEnquete,
  FigurinhaNovoSingle,
  FigurinhaObjeto,
  FigurinhaOucaNaRadioOn,
  FigurinhaTocandoAgora,
  OBJETOS,
} from "@/components/figurinhas/pacote";
import {
  caixaCartao,
  caixaFigurinha,
  type Caixa,
  type FaixaFigurinha,
  type FigurinhaStory,
  type IdObjeto,
  type MusicaStory,
  type TipoFigurinha,
} from "@/lib/stories/figurinhas";
import { caixaInterativo, type Interativo, type TipoInterativo } from "@/lib/stories/interativos";

import { SOMBRA_FIGURINHA } from "./exportar";

/** Mesma sombra da exportação, em unidades do palco. */
const svgNoPalco: CSSProperties = {
  width: "100%",
  height: "100%",
  display: "block",
  filter: `drop-shadow(0 ${SOMBRA_FIGURINHA.y}px ${SOMBRA_FIGURINHA.desfoque}px ${SOMBRA_FIGURINHA.cor})`,
};

export const NOME_FIGURINHA: Record<TipoFigurinha, string> = {
  objeto: "Figurinha",
  tocando: "Tocando agora",
  novo: "Novo single",
  aovivo: "Ao vivo",
  ouca: "Ouça na radioOn",
};
export const nomeObjeto = (id: IdObjeto | undefined) => OBJETOS.find((o) => o.id === id)?.nome ?? "Figurinha";

/** Desenho de uma figurinha (o SVG que aparece na tela é o mesmo que vira pixels ao publicar). */
function Desenho({ f, style }: { f: FigurinhaStory; style: CSSProperties }) {
  const props = { variante: f.variante, style };
  switch (f.tipo) {
    case "objeto":
      return <FigurinhaObjeto id={f.objeto ?? "vinil"} rotulo={nomeObjeto(f.objeto)} {...props} />;
    case "tocando":
      return <FigurinhaTocandoAgora faixa={f.faixa ?? { titulo: "", artista: "" }} {...props} />;
    case "novo":
      return <FigurinhaNovoSingle {...props} />;
    case "aovivo":
      return <FigurinhaAoVivo style={style} />;
    case "ouca":
      return <FigurinhaOucaNaRadioOn {...props} />;
  }
}

/**
 * Item no palco: o invólucro posicionado (`data-alvo`) recebe o `transform` direto durante o gesto; o miolo é a caixa
 * com o desenho, focável para a alternativa de teclado.
 */
function ItemPalco({
  alvo,
  pos,
  caixa,
  rotulo,
  onKeyDown,
  children,
}: {
  alvo: string;
  pos: { x: number; y: number; escala: number; rotacao: number };
  caixa: Caixa;
  rotulo: string;
  onKeyDown: (e: React.KeyboardEvent) => void;
  children: ReactNode;
}) {
  return (
    <div data-alvo={alvo} className="absolute" style={{ left: pos.x, top: pos.y, transform: `rotate(${pos.rotacao}rad) scale(${pos.escala})` }}>
      <div
        role="button"
        tabIndex={0}
        aria-label={rotulo}
        onKeyDown={onKeyDown}
        className="absolute cursor-grab rounded-[32px] outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
        style={{ left: -caixa.largura / 2, top: -caixa.altura / 2, width: caixa.largura, height: caixa.altura }}
      >
        {children}
      </div>
    </div>
  );
}

const DICA = "Arraste para mover, pince para girar e mudar o tamanho; setas, + e − pelo teclado; Delete tira";

export function FigurinhaNoPalco({ f, alvo, onKeyDown }: { f: FigurinhaStory; alvo: string; onKeyDown: (e: React.KeyboardEvent) => void }) {
  const nome = f.tipo === "objeto" ? nomeObjeto(f.objeto) : f.tipo === "tocando" && f.faixa ? `Tocando agora: ${f.faixa.titulo}` : NOME_FIGURINHA[f.tipo];
  const cor = f.tipo === "aovivo" ? "" : `; tocar troca a cor (agora ${f.variante === "ambar" ? "âmbar" : f.variante})`;
  return (
    <ItemPalco alvo={alvo} pos={f} caixa={caixaFigurinha(f.tipo)} rotulo={`Figurinha: ${nome}${cor}. ${DICA}`} onKeyDown={onKeyDown}>
      <Desenho f={f} style={svgNoPalco} />
    </ItemPalco>
  );
}

/** Enquete ou contagem no palco (#387): não vira pixels; tocar reabre o formulário. */
export function InterativoNoPalco({ i, agora, alvo, onKeyDown }: { i: Interativo; agora: number; alvo: string; onKeyDown: (e: React.KeyboardEvent) => void }) {
  const nome = i.tipo === "enquete" ? `Enquete: ${i.pergunta ? `${i.pergunta} ` : ""}${i.opcoes.join(" ou ")}` : `Contagem regressiva: ${i.titulo}`;
  return (
    <ItemPalco alvo={alvo} pos={i} caixa={caixaInterativo(i.tipo)} rotulo={`${nome}. Enter edita. ${DICA}`} onKeyDown={onKeyDown}>
      <DesenhoInterativo i={i} agora={agora} style={svgNoPalco} />
    </ItemPalco>
  );
}

export function MusicaNoPalco({ m, capa, alvo, onKeyDown }: { m: MusicaStory; capa: string | null; alvo: string; onKeyDown: (e: React.KeyboardEvent) => void }) {
  const faixa: FaixaFigurinha = { titulo: m.faixa.title, artista: m.faixa.artistName, capa };
  return (
    <ItemPalco
      alvo={alvo}
      pos={m}
      caixa={caixaCartao(m.tamanho)}
      rotulo={`Música: ${m.faixa.title}, ${m.faixa.artistName}. Cartão ${m.tamanho === "medio" ? "médio" : m.tamanho}; tocar troca a cor. ${DICA}`}
      onKeyDown={onKeyDown}
    >
      <CartaoMusica faixa={faixa} tamanho={m.tamanho} variante={m.variante} style={svgNoPalco} />
    </ItemPalco>
  );
}

/* ---------------------------------------------------------------- gaveta ---------------------------------------------------------------- */

export type EscolhaGaveta = { tipo: TipoFigurinha; objeto?: IdObjeto } | { tipo: "musica" } | { tipo: TipoInterativo };

function ItemGaveta({ nome, children, aoTocar, larga }: { nome: string; children: ReactNode; aoTocar: () => void; larga?: boolean }) {
  return (
    <li className={larga ? "col-span-2" : ""}>
      <button
        type="button"
        aria-label={nome}
        onClick={aoTocar}
        className="foco-claro grid min-h-11 w-full place-items-center rounded-xl p-1.5 transition-[transform,background-color] duration-150 hover:bg-white/10 active:scale-95 motion-reduce:transition-none"
      >
        {children}
      </button>
    </li>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="px-1 text-sm font-semibold text-white/75">{titulo}</h3>
      <ul className="grid grid-cols-4 gap-1">{children}</ul>
    </section>
  );
}

const cheio = { width: "100%", height: "auto", display: "block" } as const;

/**
 * Gaveta do pacote radioOn (#387) sobre o palco: tocar adiciona a figurinha. "Tocando agora" só aparece com uma faixa no
 * player; "Música" abre a escolha da faixa e do trecho.
 */
export function GavetaFigurinhas({
  tocando,
  temMusicas,
  fechar,
  escolher,
}: {
  tocando: FaixaFigurinha | null;
  temMusicas: boolean;
  fechar: () => void;
  escolher: (e: EscolhaGaveta) => void;
}) {
  return (
    <div
      className="absolute inset-0 z-10 flex flex-col justify-end bg-night-900/45"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) fechar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") fechar();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="gaveta-figurinhas" className="flex max-h-[78%] flex-col rounded-t-3xl bg-night-900 text-white">
        <div className="relative flex items-center justify-between px-4 pt-3 pb-1">
          <span aria-hidden="true" className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30" />
          <h2 id="gaveta-figurinhas" className="pt-2 text-base font-semibold">
            Figurinhas
          </h2>
          <button type="button" autoFocus onClick={fechar} aria-label="Fechar figurinhas" className="foco-claro mt-1 grid size-11 place-items-center rounded-full hover:bg-white/10">
            <XIcon size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
          {tocando || temMusicas ? (
            <Grupo titulo="Música">
              {tocando ? (
                <ItemGaveta larga nome="Tocando agora" aoTocar={() => escolher({ tipo: "tocando" })}>
                  <FigurinhaTocandoAgora faixa={tocando} style={cheio} />
                </ItemGaveta>
              ) : null}
              {temMusicas ? (
                <ItemGaveta larga nome="Música com trecho" aoTocar={() => escolher({ tipo: "musica" })}>
                  <CartaoMusica faixa={tocando ?? { titulo: "Sua música", artista: "Escolha a faixa e o trecho" }} tamanho="medio" style={cheio} />
                </ItemGaveta>
              ) : null}
            </Grupo>
          ) : null}
          <Grupo titulo="Para responder">
            <ItemGaveta larga nome="Enquete" aoTocar={() => escolher({ tipo: "enquete" })}>
              <FigurinhaEnquete pergunta="Qual a próxima?" opcoes={["Esta", "Aquela"]} style={cheio} />
            </ItemGaveta>
            <ItemGaveta larga nome="Contagem regressiva" aoTocar={() => escolher({ tipo: "contagem" })}>
              <FigurinhaContagem titulo="Seu lançamento" restante={{ dias: 3, horas: 12, min: 30 }} style={cheio} />
            </ItemGaveta>
          </Grupo>
          <Grupo titulo="Lançamento">
            <ItemGaveta larga nome="Novo single" aoTocar={() => escolher({ tipo: "novo" })}>
              <FigurinhaNovoSingle style={cheio} />
            </ItemGaveta>
            <ItemGaveta larga nome="Ouça na radioOn" aoTocar={() => escolher({ tipo: "ouca" })}>
              <FigurinhaOucaNaRadioOn style={cheio} />
            </ItemGaveta>
            <ItemGaveta larga nome="Ao vivo" aoTocar={() => escolher({ tipo: "aovivo" })}>
              <FigurinhaAoVivo style={{ width: "62%", height: "auto" }} />
            </ItemGaveta>
          </Grupo>
          <Grupo titulo="Objetos">
            {OBJETOS.map((o) => (
              <ItemGaveta key={o.id} nome={o.nome} aoTocar={() => escolher({ tipo: "objeto", objeto: o.id })}>
                <FigurinhaObjeto id={o.id} style={cheio} />
              </ItemGaveta>
            ))}
          </Grupo>
        </div>
      </div>
    </div>
  );
}
