"use client";

/* eslint-disable @next/next/no-img-element -- marca-d'água e foto de exemplo locais (sem otimizador: cota). */
import {
  ArrowUUpLeftIcon as Desfazer,
  ArrowUUpRightIcon as Refazer,
  CassetteTapeIcon as Cassete,
  EyedropperIcon as ContaGotas,
  HeadphonesIcon as Fone,
  HighlighterIcon as Destaque,
  InstagramLogoIcon as Instagram,
  LayoutIcon as Modelos,
  LinkSimpleIcon as Link,
  MicrophoneIcon as Microfone,
  PauseIcon as Pausa,
  PlayIcon as Play,
  StickerIcon as Figurinha,
  TextAlignCenterIcon as AlinharCentro,
  TextAlignLeftIcon as AlinharEsq,
  TextAaIcon as Texto,
  TrashIcon as Lixeira,
  VinylRecordIcon as Vinil,
  WaveformIcon as Onda,
  XIcon as Fechar,
} from "@phosphor-icons/react";
import { useState, type CSSProperties, type ReactNode } from "react";

import { Capa } from "@/components/capa";
import { capaGerada, type FaixaListada } from "@/lib/radio/rules";

import { FUNDOS, MODELOS, ROTULO_ESTILO, type Cena, type EstiloMusica, type EstiloTexto, type Fundo, type TextoCena, type TipoFigurinha } from "@/lib/stories/cena-v3";

const FONTE: Record<EstiloTexto, CSSProperties> = {
  forte: { fontWeight: 900, textTransform: "uppercase", letterSpacing: "-0.03em", lineHeight: 0.92 },
  limpo: { fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.1 },
  mono: { fontFamily: "var(--font-geist-mono)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.12em", lineHeight: 1.3 },
  fino: { fontWeight: 200, letterSpacing: "-0.02em", lineHeight: 1 },
};
const ROTULO_FONTE: Record<EstiloTexto, string> = { forte: "Forte", limpo: "Limpo", mono: "Mono", fino: "Fino" };

// ————— Palco: a cena em unidades do contêiner (cqw), igual no canvas e nas miniaturas —————

function FundoDe({ fundo, faixa }: { fundo: Fundo; faixa: FaixaListada }) {
  const c = capaGerada(faixa.title);
  if (fundo === "gradiente") return <div className="absolute inset-0" style={{ background: `linear-gradient(${c.angulo}deg, ${c.cor}, ${c.cor2} 78%)` }} />;
  if (fundo === "marca")
    return <div className="absolute inset-0 bg-night-900" style={{ backgroundImage: "radial-gradient(90% 55% at 50% 38%, rgb(232 154 60 / 0.22), transparent 70%)" }} />;
  if (fundo === "foto") return <img src="/demo/artista-lia.svg" alt="" className="absolute inset-0 size-full object-cover brightness-75" />;
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <div className="absolute -inset-[20%] scale-110 blur-[10cqw] brightness-[0.7] saturate-150 [&>*]:size-full">
        <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-full" />
      </div>
    </div>
  );
}

function Barras({ n = 28, cor = "white", progresso = 0.4 }: { n?: number; cor?: string; progresso?: number }) {
  return (
    <div aria-hidden="true" className="flex h-[7cqw] items-center gap-[0.6cqw]">
      {Array.from({ length: n }, (_, i) => {
        const h = 25 + ((i * 37) % 75);
        return <span key={i} className="w-[1cqw] flex-1 rounded-full" style={{ height: `${h}%`, background: i / n < progresso ? "#e89a3c" : cor, opacity: i / n < progresso ? 1 : 0.55 }} />;
      })}
    </div>
  );
}

/** A música nos 4 estilos (tocar alterna): capa grande → disco → mini player → cartão com onda. */
function Musica({ faixa, estilo }: { faixa: FaixaListada; estilo: EstiloMusica }) {
  const capa = <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-full" />;
  const nome = (
    <>
      <span className="block truncate text-[5.4cqw] font-bold leading-tight">{faixa.title}</span>
      <span className="block truncate text-[3.8cqw] text-white/75">{faixa.artistName}</span>
    </>
  );
  if (estilo === 0)
    return (
      <div className="flex w-[64cqw] flex-col gap-[3cqw]">
        <div className="aspect-square overflow-hidden rounded-[3cqw] shadow-[0_6cqw_10cqw_-4cqw_rgb(0_0_0/0.7)] [&>*]:!rounded-none">{capa}</div>
        <div className="text-left">{nome}</div>
      </div>
    );
  if (estilo === 1)
    return (
      <div className="flex w-[62cqw] flex-col items-center gap-[3.5cqw] text-center">
        <div className="relative aspect-square w-full rounded-full shadow-[0_6cqw_10cqw_-4cqw_rgb(0_0_0/0.75)]" style={{ background: "repeating-radial-gradient(circle, #0b0e15 0 0.45cqw, #1f2533 0.45cqw 0.9cqw)" }}>
          <span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 30deg, rgb(255 255 255 / 0.1), transparent 15%, transparent 45%, rgb(232 154 60 / 0.14) 55%, transparent 65%)" }} />
          <div className="absolute inset-[31%] overflow-hidden rounded-full ring-[0.6cqw] ring-black/60 [&>*]:!rounded-none">{capa}</div>
          <span className="absolute top-1/2 left-1/2 size-[3cqw] -translate-1/2 rounded-full bg-[#07090f]" />
        </div>
        <div className="w-full">{nome}</div>
      </div>
    );
  if (estilo === 2)
    return (
      <div className="flex w-[80cqw] flex-col gap-[2.4cqw] rounded-[5cqw] bg-white/14 p-[3cqw] backdrop-blur-md ring-1 ring-white/20">
        <div className="flex items-center gap-[3cqw]">
          <div className="size-[14cqw] shrink-0 overflow-hidden rounded-[2cqw] [&>*]:!rounded-none">{capa}</div>
          <div className="min-w-0 flex-1 text-left">{nome}</div>
          <span className="flex size-[11cqw] shrink-0 items-center justify-center rounded-full bg-brand text-sobre-destaque">
            <Pausa weight="fill" className="size-[5cqw]" />
          </span>
        </div>
        <div className="h-[0.9cqw] overflow-hidden rounded-full bg-white/25">
          <div className="h-full w-[38%] rounded-full bg-brand" />
        </div>
      </div>
    );
  return (
    <div className="flex w-[74cqw] flex-col gap-[3cqw] rounded-[4cqw] bg-night-900/80 p-[4cqw] shadow-[0_6cqw_12cqw_-5cqw_rgb(0_0_0/0.8)] backdrop-blur-md">
      <div className="flex items-center gap-[3cqw]">
        <div className="size-[17cqw] shrink-0 overflow-hidden rounded-[2.4cqw] [&>*]:!rounded-none">{capa}</div>
        <div className="min-w-0 flex-1 text-left">{nome}</div>
        <Play weight="fill" className="size-[6cqw] shrink-0 text-brand" />
      </div>
      <Barras />
    </div>
  );
}

function Palheta({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className={className}>
      <path d="M24 44C17 37 8 25 8 16c0-6 7-10 16-10s16 4 16 10c0 9-9 21-16 28Z" />
      <path d="M17 17c2-2 12-2 14 0" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

const ICONE_MUSICA = { fone: Fone, microfone: Microfone, vinil: Vinil, onda: Onda, cassete: Cassete } as const;

/** Figurinhas premium (#443 item 6): linha Marca e linha Elementos de música (traço fino, branco ou âmbar). */
function FigurinhaVisual({ tipo, faixa, tam = 1 }: { tipo: TipoFigurinha; faixa: FaixaListada; tam?: number }) {
  const s = (v: number) => `${v * tam}cqw`;
  switch (tipo) {
    case "ouca":
      return (
        <span className="inline-flex items-center gap-[1.6cqw] rounded-full bg-white px-[4cqw] py-[2cqw] font-bold text-night-900 shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ fontSize: s(4) }}>
          Ouça na radio<span className="rounded-[1cqw] bg-brand px-[1cqw] text-night-900">On</span>
        </span>
      );
    case "selo":
      return <span className="flex items-center justify-center rounded-full bg-brand font-black text-night-900 shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ width: s(16), height: s(16), fontSize: s(6.5) }}>On</span>;
    case "novo":
      return <span className="inline-block rounded-[1.2cqw] border-[0.5cqw] border-brand px-[3cqw] py-[1.4cqw] font-mono font-medium tracking-[0.18em] text-brand uppercase" style={{ fontSize: s(3.4) }}>Novo single</span>;
    case "aoVivo":
      return (
        <span className="inline-flex items-center gap-[1.6cqw] rounded-full bg-night-900/85 px-[3.4cqw] py-[1.6cqw] font-mono font-medium tracking-[0.16em] text-white uppercase" style={{ fontSize: s(3.4) }}>
          <span className="size-[2cqw] rounded-full bg-brand" /> Ao vivo
        </span>
      );
    case "contagem":
      return (
        <span className="inline-flex items-end gap-[3cqw] rounded-[4cqw] bg-night-900/80 px-[5cqw] py-[3.4cqw] text-white backdrop-blur-md">
          {[["03", "dias"], ["12", "horas"], ["45", "min"]].map(([n, r]) => (
            <span key={r} className="flex flex-col items-center">
              <span className="font-mono font-medium tabular-nums" style={{ fontSize: s(9) }}>{n}</span>
              <span className="font-mono tracking-[0.14em] text-white/70 uppercase" style={{ fontSize: s(2.6) }}>{r}</span>
            </span>
          ))}
        </span>
      );
    case "enquete":
      return (
        <span className="flex w-[64cqw] flex-col gap-[2cqw] rounded-[4cqw] bg-white p-[4cqw] text-night-900 shadow-[0_3cqw_8cqw_-3cqw_rgb(0_0_0/0.6)]" style={{ fontSize: s(3.8) }}>
          <span className="font-bold">Qual a próxima?</span>
          {["Acústica", "Remix"].map((o) => <span key={o} className="rounded-[2cqw] bg-night-900/8 px-[3cqw] py-[2cqw] font-semibold">{o}</span>)}
        </span>
      );
    case "link":
      return (
        <span className="inline-flex max-w-[70cqw] items-center gap-[1.6cqw] rounded-[2cqw] bg-white px-[3.4cqw] py-[2cqw] font-semibold text-brand shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ fontSize: s(3.8) }}>
          <Link weight="bold" className="size-[4.4cqw] shrink-0" /> <span className="truncate uppercase">{faixa.title}</span>
        </span>
      );
    case "palheta":
      return <Palheta className="text-white" />;
    default: {
      const I = ICONE_MUSICA[tipo];
      return <I weight="thin" className="size-full text-white" />;
    }
  }
}

function Posicionado({ x, y, rot = 0, children, largura }: { x: number; y: number; rot?: number; children: ReactNode; largura?: number }) {
  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%) rotate(${rot}deg)`, width: largura ? `${largura}cqw` : undefined, height: largura ? `${largura}cqw` : undefined }}>
      {children}
    </div>
  );
}

/** A cena inteira em 9:16, medida pela largura do contêiner (canvas e miniaturas usam o mesmo componente). */
export function Palco({ cena, faixa, cursor = false, guias = false, aoTocarFundo, aoTocarMusica }: { cena: Cena; faixa: FaixaListada; cursor?: boolean; guias?: boolean; aoTocarFundo?: () => void; aoTocarMusica?: () => void }) {
  return (
    <div className="@container relative aspect-[9/16] w-full overflow-hidden text-white select-none" style={{ containerType: "inline-size" }}>
      {aoTocarFundo ? (
        <button type="button" aria-label="Trocar o fundo" onClick={aoTocarFundo} className="absolute inset-0 block cursor-default">
          <FundoDe fundo={cena.fundo} faixa={faixa} />
        </button>
      ) : (
        <FundoDe fundo={cena.fundo} faixa={faixa} />
      )}
      {guias && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute inset-[6cqw_6cqw] rounded-[3cqw] border border-dashed border-white/35" />
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-brand" />
          <span className="absolute inset-x-0 top-[46%] h-px bg-brand/70" />
        </div>
      )}
      {cena.figurinhas.map((f, i) => (
        <Posicionado key={`f${i}`} x={f.x} y={f.y} rot={f.rot} largura={["fone", "microfone", "vinil", "onda", "palheta", "cassete"].includes(f.tipo) ? (f.tam ?? 14) : undefined}>
          <FigurinhaVisual tipo={f.tipo} faixa={faixa} tam={["fone", "microfone", "vinil", "onda", "palheta", "cassete"].includes(f.tipo) ? 1 : (f.tam ?? 1)} />
        </Posicionado>
      ))}
      {cena.musica && (
        <Posicionado x={cena.musica.x} y={cena.musica.y} rot={cena.musica.rot}>
          {aoTocarMusica ? (
            <button type="button" onClick={aoTocarMusica} aria-label={`Estilo da música: ${ROTULO_ESTILO[cena.musica.estilo]}. Tocar para trocar`} data-testid="musica-story" className="block" style={{ transform: `scale(${cena.musica.escala})` }}>
              <Musica faixa={faixa} estilo={cena.musica.estilo} />
            </button>
          ) : (
            <div style={{ transform: `scale(${cena.musica.escala})` }}>
              <Musica faixa={faixa} estilo={cena.musica.estilo} />
            </div>
          )}
        </Posicionado>
      )}
      {cena.textos.map((t, i) => (
        <div key={`t${i}`} className="absolute w-[84cqw] whitespace-pre-line" style={{ left: `${t.x}%`, top: `${t.y}%`, transform: t.alinhar === "esq" ? "translateY(-50%)" : "translate(-50%, -50%)", textAlign: t.alinhar === "esq" ? "left" : "center", fontSize: `${t.tam}cqw`, color: t.cor ?? "white", ...FONTE[t.estilo] }}>
          <span className={t.destaque ? "box-decoration-clone rounded-[1cqw] bg-white px-[1.4cqw] text-night-900" : "drop-shadow-[0_0.4cqw_1.2cqw_rgb(0_0_0/0.45)]"}>{t.t}</span>
          {cursor && i === cena.textos.length - 1 && <span aria-hidden="true" className="ml-[0.4cqw] inline-block h-[0.9em] w-[0.5cqw] translate-y-[0.1em] animate-pulse bg-brand" />}
        </div>
      ))}
      <img src="/brand/logo.png" alt="" aria-hidden="true" className="pointer-events-none absolute bottom-[4cqw] left-[5cqw] w-[17cqw] opacity-45" />
    </div>
  );
}

// ————— Editor (chrome em volta do palco) —————

export type TelaProto = "abertura" | "arrastar" | "texto" | "figurinhas" | "modelos";

const botaoVidro = "foco-claro flex size-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-transform duration-[var(--ds-mov-rapido)] active:scale-90 disabled:opacity-40";

/**
 * Editor de stories v3 (#443, checkpoint de design): começa pela música no canvas; tocar no fundo alterna o fundo e
 * tocar na música alterna o estilo; ferramentas à direita (texto, figurinhas, modelos); desfazer/refazer sempre à
 * vista; rodapé com "Instagram" (exportar 9:16) e Publicar. Estado só local nesta fatia.
 */
export function EditorStoryV3({ faixa, tela: inicial, cena: cenaInicial }: { faixa: FaixaListada; tela: TelaProto; cena: Cena }) {
  const [hist, setHist] = useState<{ pilha: Cena[]; i: number }>({ pilha: [cenaInicial], i: 0 });
  const [tela, setTela] = useState<TelaProto>(inicial);
  const cena = hist.pilha[hist.i]!;
  const mudar = (f: (c: Cena) => Cena) => setHist((h) => ({ pilha: [...h.pilha.slice(0, h.i + 1), f(h.pilha[h.i]!)], i: h.i + 1 }));
  const texto = cena.textos.at(-1);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" data-testid="editor-story-v3">
      <div className="relative mx-auto w-full max-w-[min(100vw,calc((100dvh-4.5rem)*9/16))] flex-none overflow-hidden rounded-b-[1.25rem]">
        <Palco
          cena={cena}
          faixa={faixa}
          cursor={tela === "texto"}
          guias={tela === "arrastar"}
          aoTocarFundo={() => mudar((c) => ({ ...c, fundo: FUNDOS[(FUNDOS.indexOf(c.fundo) + 1) % FUNDOS.length]! }))}
          aoTocarMusica={() => mudar((c) => (c.musica ? { ...c, musica: { ...c.musica, estilo: (((c.musica.estilo + 1) % 4) as EstiloMusica) } } : c))}
        />
        {/* Topo: fechar e desfazer/refazer sempre visíveis. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <button type="button" aria-label="Fechar o editor" className={`${botaoVidro} pointer-events-auto`}><Fechar className="size-5" /></button>
          <div className="pointer-events-auto flex gap-2">
            <button type="button" aria-label="Desfazer" disabled={hist.i === 0} onClick={() => setHist((h) => ({ ...h, i: Math.max(0, h.i - 1) }))} className={botaoVidro}><Desfazer className="size-5" /></button>
            <button type="button" aria-label="Refazer" disabled={hist.i === hist.pilha.length - 1} onClick={() => setHist((h) => ({ ...h, i: Math.min(h.pilha.length - 1, h.i + 1) }))} className={botaoVidro}><Refazer className="size-5" /></button>
          </div>
        </div>
        {/* Ferramentas à direita. */}
        {tela !== "texto" && (
          <div className="absolute top-16 right-3 flex flex-col gap-2">
            <button type="button" aria-label="Texto" onClick={() => { mudar((c) => ({ ...c, textos: [...c.textos, { t: "Novo single sexta", estilo: "forte", x: 50, y: 16, tam: 11 }] })); setTela("texto"); }} className={botaoVidro}><Texto className="size-5" /></button>
            <button type="button" aria-label="Figurinhas" onClick={() => setTela("figurinhas")} className={botaoVidro}><Figurinha className="size-5" /></button>
            <button type="button" aria-label="Modelos" onClick={() => setTela("modelos")} className={botaoVidro}><Modelos className="size-5" /></button>
          </div>
        )}
        {tela === "arrastar" && (
          <span aria-hidden="true" className="absolute bottom-6 left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full border border-white/40 bg-black/40 backdrop-blur-md">
            <Lixeira className="size-6" />
          </span>
        )}
      </div>

      {tela === "texto" && texto ? (
        <BarraTexto
          texto={texto}
          faixa={faixa}
          aoMudar={(t) => mudar((c) => ({ ...c, textos: [...c.textos.slice(0, -1), { ...c.textos.at(-1)!, ...t }] }))}
          aoConcluir={() => setTela("abertura")}
        />
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-1 items-center gap-3 px-4 py-3">
          <button type="button" className="foco-claro inline-flex min-h-12 items-center gap-2 rounded-full bg-white/12 px-4 font-semibold hover:bg-white/18" data-testid="exportar-instagram">
            <Instagram className="size-5" aria-hidden="true" /> Instagram
          </button>
          <button type="button" className="foco-claro inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand font-bold text-sobre-destaque">Publicar</button>
        </div>
      )}

      {tela === "figurinhas" && <PainelFigurinhas faixa={faixa} aoFechar={() => setTela("abertura")} aoEscolher={(tipo) => { mudar((c) => ({ ...c, figurinhas: [...c.figurinhas, { tipo, x: 50, y: 20, tam: tipo === "contagem" || tipo === "ouca" ? 1 : 14 }] })); setTela("abertura"); }} />}
      {tela === "modelos" && <PainelModelos faixa={faixa} aoFechar={() => setTela("abertura")} aoEscolher={(c) => { mudar(() => c); setTela("abertura"); }} />}
    </div>
  );
}

const CORES = ["#ffffff", "#e89a3c", "#00112a", "#f4b562", "#ff6b6b"];

/** Barra acima do teclado (#443 item 4): 4 estilos de fonte, cor (com conta-gotas da capa), fundo destacado e alinhamento. */
function BarraTexto({ texto, faixa, aoMudar, aoConcluir }: { texto: TextoCena; faixa: FaixaListada; aoMudar: (t: Partial<TextoCena>) => void; aoConcluir: () => void }) {
  const doCapa = capaGerada(faixa.title).cor;
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-2 px-3 pt-3" data-testid="barra-texto">
      <div className="flex items-center gap-2">
        <div role="radiogroup" aria-label="Fonte" className="flex flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {(Object.keys(FONTE) as EstiloTexto[]).map((e) => (
            <button key={e} type="button" role="radio" aria-checked={texto.estilo === e} onClick={() => aoMudar({ estilo: e })} className="foco-claro min-h-11 shrink-0 rounded-full px-3.5 text-sm text-white/85 ring-1 ring-white/20 aria-checked:bg-white aria-checked:text-night-900 aria-checked:ring-0" style={FONTE[e]}>
              {ROTULO_FONTE[e]}
            </button>
          ))}
        </div>
        <button type="button" onClick={aoConcluir} className="foco-claro min-h-11 shrink-0 rounded-full px-3 font-semibold text-brand">Pronto</button>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Cor da capa (conta-gotas)" onClick={() => aoMudar({ cor: doCapa })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full ring-1 ring-white/25" style={{ background: doCapa }}>
          <ContaGotas className="size-5 text-white drop-shadow" aria-hidden="true" />
        </button>
        <div role="radiogroup" aria-label="Cor do texto" className="flex flex-1 gap-1">
          {CORES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={(texto.cor ?? "#ffffff") === c} aria-label={`Cor ${c}`} onClick={() => aoMudar({ cor: c })} className="foco-claro group flex size-11 items-center justify-center rounded-full">
              <span className="size-7 rounded-full ring-2 ring-white/30 group-aria-checked:ring-white" style={{ background: c }} />
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={!!texto.destaque} aria-label="Fundo destacado" onClick={() => aoMudar({ destaque: !texto.destaque })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full text-white aria-pressed:bg-white aria-pressed:text-night-900"><Destaque className="size-5" /></button>
        <button type="button" aria-label={texto.alinhar === "esq" ? "Centralizar" : "Alinhar à esquerda"} onClick={() => aoMudar({ alinhar: texto.alinhar === "esq" ? "centro" : "esq", x: texto.alinhar === "esq" ? 50 : 8 })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full text-white">
          {texto.alinhar === "esq" ? <AlinharEsq className="size-5" /> : <AlinharCentro className="size-5" />}
        </button>
      </div>
      <div aria-hidden="true" className="-mx-3 mt-1 flex-1 rounded-t-2xl bg-white/8" />
    </div>
  );
}

function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-[60] flex items-end bg-black/45 backdrop-blur-[2px]" onClick={aoFechar}>
      <div className="ds-subir mx-auto flex max-h-[72dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-[1.5rem] bg-[#0b0f17]/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] ring-1 ring-white/10 backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-white/25" />
        <h2 className="text-base font-bold">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}

const MARCA: TipoFigurinha[] = ["ouca", "selo", "novo", "aoVivo", "contagem", "enquete", "link"];
const ELEMENTOS: TipoFigurinha[] = ["fone", "microfone", "vinil", "onda", "palheta", "cassete"];
const NOME_FIGURINHA: Record<TipoFigurinha, string> = {
  ouca: "Ouça na radioOn", selo: "Selo On", novo: "Novo single", aoVivo: "Ao vivo", contagem: "Contagem", enquete: "Enquete", link: "Link da faixa",
  fone: "Fone", microfone: "Microfone", vinil: "Vinil", onda: "Onda", palheta: "Palheta", cassete: "Cassete",
};

/** Figurinhas em 2 linhas roláveis: Marca e Elementos de música. */
function PainelFigurinhas({ faixa, aoFechar, aoEscolher }: { faixa: FaixaListada; aoFechar: () => void; aoEscolher: (t: TipoFigurinha) => void }) {
  const linha = (titulo: string, tipos: TipoFigurinha[], elemento: boolean) => (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-white/70">{titulo}</h3>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {tipos.map((t) => (
          <li key={t} className="shrink-0 snap-start">
            <button type="button" onClick={() => aoEscolher(t)} aria-label={NOME_FIGURINHA[t]} className={`foco-claro relative flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-white/6 ring-1 ring-white/8 hover:bg-white/10 ${elemento ? "w-22" : "w-36"}`}>
              {elemento ? (
                <span className="block size-14"><FigurinhaVisual tipo={t} faixa={faixa} /></span>
              ) : (
                // Palco virtual de 360 px reduzido à metade: a figurinha fica na mesma proporção do canvas.
                <span aria-hidden="true" className="absolute top-1/2 left-1/2 flex w-[360px] -translate-1/2 scale-50 justify-center" style={{ containerType: "inline-size" }}>
                  <FigurinhaVisual tipo={t} faixa={faixa} />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <Folha titulo="Figurinhas" aoFechar={aoFechar}>
      {linha("Marca", MARCA, false)}
      {linha("Elementos de música", ELEMENTOS, true)}
    </Folha>
  );
}

function PainelModelos({ faixa, aoFechar, aoEscolher }: { faixa: FaixaListada; aoFechar: () => void; aoEscolher: (c: Cena) => void }) {
  return (
    <Folha titulo="Modelos" aoFechar={aoFechar}>
      <ul className="grid grid-cols-3 gap-2.5" data-testid="modelos">
        {MODELOS.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => aoEscolher(m.cena)} className="foco-claro flex w-full flex-col gap-1.5 rounded-xl text-left">
              <span className="block overflow-hidden rounded-xl ring-1 ring-white/10"><Palco cena={m.cena} faixa={faixa} /></span>
              <span className="truncate text-xs font-semibold text-white/85">{m.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </Folha>
  );
}
