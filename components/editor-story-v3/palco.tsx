"use client";

/* eslint-disable @next/next/no-img-element -- marca-d'água e foto de exemplo locais (sem otimizador: cota). */
import { CassetteTapeIcon, HeadphonesIcon, LinkSimpleIcon, MicrophoneIcon, PauseIcon, PlayIcon, VinylRecordIcon, WaveformIcon } from "@phosphor-icons/react";
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

import { Capa } from "@/components/capa";
import { DesenhoInterativo } from "@/components/figurinhas/interativas";
import { capaGerada } from "@/lib/radio/rules";
import { ALTURA, LARGURA } from "@/lib/stories/editor";
import { caixaInterativo } from "@/lib/stories/interativos";

import { COR_STORY as C, ehElemento, MARCA_DAGUA, MARGEM_SEGURA, ROTULO_ESTILO, type Cena, type EstiloMusica, type EstiloTexto, type Fundo, type TextoCena, type TipoFigurinha } from "@/lib/stories/cena-v3";

/** O mínimo da faixa que o story mostra. */
export type FaixaStory = { id: string; title: string; artistName: string; hasCover: boolean; durationSec?: number | null };

export const FONTE: Record<EstiloTexto, CSSProperties> = {
  forte: { fontWeight: 900, textTransform: "uppercase", letterSpacing: "-0.03em", lineHeight: 0.92 },
  limpo: { fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.1 },
  mono: { fontFamily: "var(--font-geist-mono)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.12em", lineHeight: 1.3 },
  fino: { fontWeight: 200, letterSpacing: "-0.02em", lineHeight: 1 },
};
export const ROTULO_FONTE: Record<EstiloTexto, string> = { forte: "Forte", limpo: "Limpo", mono: "Mono", fino: "Fino" };

export const NOME_FIGURINHA: Record<TipoFigurinha, string> = {
  ouca: "Ouça na radioOn", selo: "Selo On", novo: "Novo single", aoVivo: "Ao vivo", link: "Link da faixa",
  fone: "Fone", microfone: "Microfone", vinil: "Vinil", onda: "Onda", palheta: "Palheta", cassete: "Cassete",
};

/** Cores do gradiente da capa (da capa real, quando lida; senão a arte gerada do app). */
export function coresDoFundo(faixa: FaixaStory, cores?: [string, string] | null): { angulo: number; cor: string; cor2: string } {
  const g = capaGerada(faixa.title);
  return cores ? { angulo: 160, cor: cores[0], cor2: cores[1] } : { angulo: g.angulo, cor: g.cor, cor2: g.cor2 };
}

/** Foto do aparelho desenhada num canvas (cobre o palco): nada do arquivo vira endereço no DOM. */
function FotoCanvas({ img }: { img: HTMLImageElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.width = 720;
    c.height = 1280;
    const k = Math.max(720 / img.naturalWidth, 1280 / img.naturalHeight);
    ctx.drawImage(img, (720 - img.naturalWidth * k) / 2, (1280 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  }, [img]);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full brightness-75" />;
}

function FundoDe({ fundo, faixa, foto, exemplo, cores }: { fundo: Fundo; faixa: FaixaStory; foto: HTMLImageElement | null; exemplo: boolean; cores?: [string, string] | null }) {
  if (fundo === "gradiente") {
    const c = coresDoFundo(faixa, cores);
    return <div className="absolute inset-0" style={{ background: `linear-gradient(${c.angulo}deg, ${c.cor}, ${c.cor2} 78%)` }} />;
  }
  if (fundo === "foto" && foto) return <FotoCanvas img={foto} />;
  if (fundo === "foto" && exemplo) return <img src="/demo/artista-lia.svg" alt="" className="absolute inset-0 size-full object-cover brightness-75" />;
  // Sem foto escolhida, o fundo "foto" mostra o marinho da marca (igual no PNG).
  if (fundo === "marca" || fundo === "foto") return <div className="absolute inset-0" style={{ background: C.marinho, backgroundImage: "radial-gradient(90% 55% at 50% 38%, rgb(232 154 60 / 0.22), transparent 70%)" }} />;
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <div className="absolute -inset-[20%] scale-110 blur-[10cqw] brightness-[0.7] saturate-150 [&>*]:size-full">
        <Capa id={faixa.id} title={faixa.title} hasCover={faixa.hasCover} className="size-full" />
      </div>
    </div>
  );
}

/** Alturas fixas das barras da onda (as mesmas no PNG). */
export const BARRAS = Array.from({ length: 28 }, (_, i) => 25 + ((i * 37) % 75));

function Barras({ progresso = 0.4 }: { progresso?: number }) {
  return (
    <div aria-hidden="true" className="flex h-[7cqw] items-center gap-[0.6cqw]">
      {BARRAS.map((h, i) => {
        const feito = i / BARRAS.length < progresso;
        return <span key={i} className="w-[1cqw] flex-1 rounded-full" style={{ height: `${h}%`, background: feito ? C.ambar : C.branco, opacity: feito ? 1 : 0.55 }} />;
      })}
    </div>
  );
}

/** A música nos 4 estilos (tocar alterna): capa grande → disco → mini player → cartão com onda. */
export function Musica({ faixa, estilo }: { faixa: FaixaStory; estilo: EstiloMusica }) {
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
          <span className="absolute top-1/2 left-1/2 size-[3cqw] -translate-1/2 rounded-full" style={{ background: C.marinho2 }} />
        </div>
        <div className="w-full">{nome}</div>
      </div>
    );
  if (estilo === 2)
    return (
      <div className="flex w-[80cqw] flex-col gap-[2.4cqw] rounded-[5cqw] bg-white/14 p-[3cqw] ring-1 ring-white/20 backdrop-blur-md">
        <div className="flex items-center gap-[3cqw]">
          <div className="size-[14cqw] shrink-0 overflow-hidden rounded-[2cqw] [&>*]:!rounded-none">{capa}</div>
          <div className="min-w-0 flex-1 text-left">{nome}</div>
          <span className="flex size-[11cqw] shrink-0 items-center justify-center rounded-full" style={{ background: C.ambar, color: C.marinho }}>
            <PauseIcon weight="fill" className="size-[5cqw]" />
          </span>
        </div>
        <div className="h-[0.9cqw] overflow-hidden rounded-full bg-white/25">
          <div className="h-full w-[38%] rounded-full" style={{ background: C.ambar }} />
        </div>
      </div>
    );
  return (
    <div className="flex w-[74cqw] flex-col gap-[3cqw] rounded-[4cqw] p-[4cqw] shadow-[0_6cqw_12cqw_-5cqw_rgb(0_0_0/0.8)] backdrop-blur-md" style={{ background: "rgb(0 17 42 / 0.8)" }}>
      <div className="flex items-center gap-[3cqw]">
        <div className="size-[17cqw] shrink-0 overflow-hidden rounded-[2.4cqw] [&>*]:!rounded-none">{capa}</div>
        <div className="min-w-0 flex-1 text-left">{nome}</div>
        <PlayIcon weight="fill" className="size-[6cqw] shrink-0" style={{ color: C.ambar }} />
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

const ICONE_MUSICA = { fone: HeadphonesIcon, microfone: MicrophoneIcon, vinil: VinylRecordIcon, onda: WaveformIcon, cassete: CassetteTapeIcon } as const;

/** Figurinhas premium (#443 item 6): linha Marca e linha Elementos de música (traço fino). */
export function FigurinhaVisual({ tipo, faixa, tam = 1 }: { tipo: TipoFigurinha; faixa: FaixaStory; tam?: number }) {
  const s = (v: number) => `${v * tam}cqw`;
  switch (tipo) {
    case "ouca":
      return (
        <span className="inline-flex items-center gap-[1.6cqw] rounded-full bg-white font-bold whitespace-nowrap shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ fontSize: s(4), padding: `${s(2)} ${s(4)}`, color: C.marinho }}>
          <span>
            Ouça na <span translate="no">radio</span>
          </span>
          <span translate="no" className="rounded-[1cqw] px-[1cqw]" style={{ background: C.ambar }}>On</span>
        </span>
      );
    case "selo":
      return <span className="flex items-center justify-center rounded-full font-black shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ width: s(16), height: s(16), fontSize: s(6.5), background: C.ambar, color: C.marinho }}>On</span>;
    case "novo":
      return <span className="inline-block rounded-[1.2cqw] border-[0.5cqw] font-mono font-medium tracking-[0.18em] whitespace-nowrap uppercase" style={{ fontSize: s(3.4), padding: `${s(1.4)} ${s(3)}`, borderColor: C.ambar, color: C.ambar }}>Novo single</span>;
    case "aoVivo":
      return (
        <span className="inline-flex items-center gap-[1.6cqw] rounded-full font-mono font-medium tracking-[0.16em] whitespace-nowrap text-white uppercase" style={{ fontSize: s(3.4), padding: `${s(1.6)} ${s(3.4)}`, background: "rgb(0 17 42 / 0.85)" }}>
          <span className="size-[2cqw] rounded-full" style={{ background: C.ambar }} /> Ao vivo
        </span>
      );
    case "link":
      return (
        <span className="inline-flex max-w-[70cqw] items-center gap-[1.6cqw] rounded-[2cqw] bg-white font-semibold shadow-[0_2cqw_5cqw_-2cqw_rgb(0_0_0/0.6)]" style={{ fontSize: s(3.8), padding: `${s(2)} ${s(3.4)}`, color: C.ambar }}>
          <LinkSimpleIcon weight="bold" className="size-[4.4cqw] shrink-0" /> <span className="truncate uppercase">{faixa.title}</span>
        </span>
      );
    case "palheta":
      return <Palheta className="size-full text-white" />;
    default: {
      const I = ICONE_MUSICA[tipo];
      return <I weight="thin" className="size-full text-white" />;
    }
  }
}

/** Props de acessibilidade e gesto de um item do palco (o editor os injeta; nas miniaturas, nada). */
export type PropsItem = (alvo: string, rotulo: string) => { role: "button"; tabIndex: 0; "aria-label": string; onKeyDown: (e: KeyboardEvent) => void } | Record<string, never>;

function Item({ alvo, x, y, rot = 0, z, largura, rotulo, props, children, esquerda = false }: { alvo: string; x: number; y: number; rot?: number; z: number; largura?: number; rotulo: string; props?: PropsItem; children: ReactNode; esquerda?: boolean }) {
  return (
    <div
      data-alvo={alvo}
      {...(props?.(alvo, rotulo) ?? {})}
      className="absolute touch-none outline-offset-4 focus-visible:outline-2 focus-visible:outline-white"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        zIndex: z,
        transform: `${esquerda ? "translateY(-50%)" : "translate(-50%, -50%)"} rotate(${rot}deg)`,
        width: largura ? `${largura}cqw` : undefined,
        height: largura ? `${largura}cqw` : undefined,
      }}
    >
      {children}
    </div>
  );
}

export function estiloTexto(t: Pick<TextoCena, "estilo" | "tam" | "cor" | "alinhar">): CSSProperties {
  return { fontSize: `${t.tam}cqw`, color: t.cor ?? C.branco, textAlign: t.alinhar === "esq" ? "left" : "center", ...FONTE[t.estilo] };
}

export type Guias = { cx: boolean; cy: boolean } | null;

/**
 * A cena inteira em 9:16, medida pela largura do contêiner (canvas e miniaturas usam o mesmo componente).
 * Camadas: sem `z`, figurinhas (1), música (2) e textos (3); segurar um item dá a ele a maior camada + 10.
 */
export function Palco({
  cena,
  faixa,
  foto = null,
  fotoExemplo = false,
  cores,
  agora = 0,
  guias = null,
  lixeira,
  editando,
  props,
}: {
  cena: Cena;
  faixa: FaixaStory | null;
  /** Foto do aparelho (já decodificada); `fotoExemplo`: nas miniaturas, sem foto, uma de exemplo. */
  foto?: HTMLImageElement | null;
  fotoExemplo?: boolean;
  cores?: [string, string] | null;
  agora?: number;
  guias?: Guias;
  lixeira?: "visivel" | "ativa" | null;
  /** Índice do texto em edição e o campo que o substitui no palco. */
  editando?: { i: number; campo: ReactNode } | null;
  props?: PropsItem;
}) {
  const base = faixa ?? { id: "", title: "radioOn", artistName: "", hasCover: false };
  const inter = cena.interativo;
  return (
    <div className="relative isolate aspect-[9/16] w-full overflow-hidden text-white select-none" style={{ containerType: "inline-size" }}>
      <FundoDe fundo={cena.fundo} faixa={base} foto={foto} exemplo={fotoExemplo} cores={cores} />
      {guias && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[900]">
          <span className="absolute rounded-[3cqw] border border-dashed border-white/35" style={{ inset: `${MARGEM_SEGURA}cqw` }} />
          {guias.cx && <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2" style={{ background: C.ambar }} />}
          {guias.cy && <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2" style={{ background: C.ambar }} />}
        </div>
      )}
      {cena.figurinhas.map((f, i) => {
        const el = ehElemento(f.tipo);
        return (
          <Item key={`f${i}`} alvo={`f${i}`} x={f.x} y={f.y} rot={f.rot} z={f.z ?? 1} largura={el ? (f.tam ?? 14) : undefined} rotulo={`Figurinha ${NOME_FIGURINHA[f.tipo]}`} props={props}>
            <FigurinhaVisual tipo={f.tipo} faixa={base} tam={el ? 1 : (f.tam ?? 1)} />
          </Item>
        );
      })}
      {inter && (
        <Item
          alvo="inter"
          x={(inter.x / LARGURA) * 100}
          y={(inter.y / ALTURA) * 100}
          rot={(inter.rotacao * 180) / Math.PI}
          z={4}
          largura={undefined}
          rotulo={inter.tipo === "enquete" ? `Enquete: ${inter.pergunta ? `${inter.pergunta} ` : ""}${inter.opcoes.join(" ou ")}. Enter edita` : `Contagem regressiva: ${inter.titulo}. Enter edita`}
          props={props}
        >
          <div style={{ width: `${(caixaInterativo(inter.tipo).largura / LARGURA) * 100 * inter.escala}cqw` }}>
            <DesenhoInterativo i={inter} agora={agora} style={{ display: "block", width: "100%", height: "auto" }} />
          </div>
        </Item>
      )}
      {cena.musica && faixa && (
        <Item alvo="musica" x={cena.musica.x} y={cena.musica.y} rot={cena.musica.rot} z={cena.musica.z ?? 2} rotulo={`Música ${faixa.title}, estilo ${ROTULO_ESTILO[cena.musica.estilo]}. Enter troca o estilo`} props={props}>
          <div data-testid="musica-story" data-estilo={cena.musica.estilo} style={{ transform: `scale(${cena.musica.escala})` }}>
            <Musica faixa={faixa} estilo={cena.musica.estilo} />
          </div>
        </Item>
      )}
      {cena.textos.map((t, i) => (
        <Item key={`t${i}`} alvo={`t${i}`} x={t.x} y={t.y} rot={t.rot} z={t.z ?? 3} rotulo={`Texto: ${t.t || "vazio"}. Enter edita`} props={editando?.i === i ? undefined : props} esquerda={t.alinhar === "esq"}>
          {editando?.i === i ? (
            editando.campo
          ) : (
            <div className="w-max max-w-[84cqw] whitespace-pre-wrap" style={estiloTexto(t)}>
              <span className={t.destaque ? "box-decoration-clone rounded-[1cqw] bg-white px-[1.4cqw]" : "drop-shadow-[0_0.4cqw_1.2cqw_rgb(0_0_0/0.45)]"} style={t.destaque ? { color: t.cor && t.cor !== C.branco ? t.cor : C.marinho } : undefined}>
                {t.t}
              </span>
            </div>
          )}
        </Item>
      ))}
      <img src="/brand/logo.png" alt="" aria-hidden="true" className="pointer-events-none absolute z-[800]" style={{ bottom: `${MARCA_DAGUA.base}cqw`, left: `${MARCA_DAGUA.x}cqw`, width: `${MARCA_DAGUA.largura}cqw`, opacity: MARCA_DAGUA.opacidade }} />
      {lixeira && (
        <span
          aria-hidden="true"
          data-testid="lixeira"
          className={`absolute bottom-[6cqw] left-1/2 z-[950] flex size-14 -translate-x-1/2 items-center justify-center rounded-full border backdrop-blur-md transition-transform duration-150 motion-reduce:transition-none ${lixeira === "ativa" ? "scale-125 border-transparent bg-[var(--ds-erro)]" : "border-white/40 bg-black/40"}`}
        >
          <svg viewBox="0 0 256 256" className="size-6" fill="currentColor" aria-hidden="true">
            <path d="M216 48h-40v-8a24 24 0 0 0-24-24h-48a24 24 0 0 0-24 24v8H40a8 8 0 0 0 0 16h8v144a16 16 0 0 0 16 16h128a16 16 0 0 0 16-16V64h8a8 8 0 0 0 0-16ZM96 40a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v8H96Zm96 168H64V64h128Z" />
          </svg>
        </span>
      )}
    </div>
  );
}
