/**
 * Figurinhas do editor de story (#387): pacote radioOn em SVG (`components/figurinhas/pacote.tsx`) e o cartão de música
 * em 3 tamanhos. Aqui ficam só os dados e as contas (caixa no palco, variantes, pilha do Desfazer), testáveis sem DOM.
 * Medidas em unidades do palco (1080 × 1920), como o resto do editor.
 */

import { ALTURA, LARGURA, type FaixaDoEditor } from "./editor.ts";

/** Variantes de cor: tocar na figurinha alterna (escuro → claro → âmbar). */
export type Variante = "escuro" | "claro" | "ambar";
const PROXIMA: Record<Variante, Variante> = { escuro: "claro", claro: "ambar", ambar: "escuro" };
export const proximaVariante = (v: Variante): Variante => PROXIMA[v];

export type IdObjeto = "vinil" | "fone" | "cassete" | "microfone" | "onda" | "equalizador" | "nota";
export type TipoFigurinha = "objeto" | "tocando" | "novo" | "aovivo" | "ouca";
export type TamanhoCartao = "pequeno" | "medio" | "grande";
export const TAMANHOS_CARTAO: readonly { id: TamanhoCartao; nome: string }[] = [
  { id: "pequeno", nome: "Pequeno" },
  { id: "medio", nome: "Médio" },
  { id: "grande", nome: "Grande" },
];

/** viewBox de cada desenho do pacote (largura × altura). */
const VIEWBOX: Record<TipoFigurinha, [number, number]> = { objeto: [64, 64], tocando: [312, 96], novo: [248, 64], aovivo: [148, 52], ouca: [256, 64] };
const VIEWBOX_CARTAO: Record<TamanhoCartao, [number, number]> = { pequeno: [248, 60], medio: [312, 104], grande: [256, 332] };
/** Largura no palco com escala 1 (a do protótipo aprovado, em % de 1080). */
const LARGURA_TIPO: Record<TipoFigurinha, number> = { objeto: 216, tocando: 842, novo: 648, aovivo: 390, ouca: 670 };
const LARGURA_CARTAO: Record<TamanhoCartao, number> = { pequeno: 690, medio: 864, grande: 670 };

export type Caixa = { largura: number; altura: number };
const caixa = ([w, h]: [number, number], largura: number): Caixa => ({ largura, altura: Math.round((largura * h) / w) });
export const caixaFigurinha = (tipo: TipoFigurinha): Caixa => caixa(VIEWBOX[tipo], LARGURA_TIPO[tipo]);
export const caixaCartao = (t: TamanhoCartao): Caixa => caixa(VIEWBOX_CARTAO[t], LARGURA_CARTAO[t]);

/** "Ao vivo" tem cor fixa (vermelho de transmissão); as demais alternam. */
export const alternaCor = (tipo: TipoFigurinha) => tipo !== "aovivo";

export type Posicao = { x: number; y: number; escala: number; rotacao: number };

/** Faixa desenhada numa figurinha; `capa` é a imagem em data URL (ou nada, e entra a arte gerada do título). */
export type FaixaFigurinha = { titulo: string; artista: string; capa?: string | null };

/** `faixa` só no "Tocando agora" (a faixa do player quando a figurinha entrou). */
export type FigurinhaStory = Posicao & { id: string; tipo: TipoFigurinha; objeto?: IdObjeto; variante: Variante; faixa?: FaixaFigurinha };

/** Variante inicial de cada figurinha (a do protótipo). */
export const VARIANTE_INICIAL: Record<TipoFigurinha, Variante> = { objeto: "escuro", tocando: "escuro", novo: "ambar", aovivo: "escuro", ouca: "claro" };

/** Figurinha nova abaixo do centro (o texto novo entra acima); cada nova entra um pouco abaixo da anterior e levemente inclinada, para não empilhar. */
export function figurinhaNova(id: string, tipo: TipoFigurinha, n: number, extra: { objeto?: IdObjeto; faixa?: FaixaFigurinha } = {}): FigurinhaStory {
  const inclinacao = [-0.06, 0.05, -0.03, 0.07, 0][n % 5];
  return { id, tipo, ...extra, variante: VARIANTE_INICIAL[tipo], x: LARGURA / 2, y: Math.round(ALTURA * (0.5 + (n % 4) * 0.1)), escala: 1, rotacao: inclinacao };
}

export type MusicaStory = Posicao & {
  faixa: FaixaDoEditor;
  /** Início do trecho de 15 s, em segundos inteiros. */
  inicio: number;
  tamanho: TamanhoCartao;
  variante: Variante;
};

export function musicaNova(faixa: FaixaDoEditor, inicio: number, tamanho: TamanhoCartao = "medio"): MusicaStory {
  return { faixa, inicio, tamanho, variante: "escuro", x: LARGURA / 2, y: Math.round(ALTURA * 0.68), escala: 1, rotacao: 0 };
}

/** Pilha do Desfazer: guarda até `max` estados anteriores. */
export const MAX_DESFAZER = 30;
export function empilhar<T>(pilha: readonly T[], estado: T, max = MAX_DESFAZER): T[] {
  return [...pilha.slice(Math.max(0, pilha.length - max + 1)), estado];
}

/** Corta o texto para caber na largura (estimativa por caractere da Geist em negrito; SVG não quebra linha). */
export function caber(texto: string, largura: number, corpo: number, fator = 0.53): string {
  const max = Math.max(4, Math.floor(largura / (corpo * fator)));
  return texto.length <= max ? texto : `${texto.slice(0, max - 1).trimEnd()}…`;
}
