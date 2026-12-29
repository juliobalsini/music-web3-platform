// Cena do editor de stories v3 (#443): tipos, cena inicial, os 6 modelos para artistas e as regras puras dos gestos
// (encaixe magnético, lixeira, camadas). Módulo comum (servidor, cliente e testes); o desenho fica em
// components/editor-story-v3/ (tela) e components/editor-story-v3/exportar.ts (PNG/WebP 9:16).
// Posições em % do palco; tamanhos em cqw (1 cqw = 1% da largura do palco = 10,8 px no PNG de 1080 × 1920).

import type { Interativo } from "./interativos.ts";

export type Fundo = "gradiente" | "desfocado" | "marca" | "foto";
export type EstiloMusica = 0 | 1 | 2 | 3;
export type EstiloTexto = "forte" | "limpo" | "mono" | "fino";
/** `z`: camada (segurar traz para frente); sem `z`, a ordem padrão (figurinhas, música, textos). */
export type TextoCena = { t: string; estilo: EstiloTexto; x: number; y: number; tam: number; cor?: string; destaque?: boolean; alinhar?: "centro" | "esq"; rot?: number; z?: number };
export type TipoFigurinha = "ouca" | "selo" | "novo" | "aoVivo" | "link" | "fone" | "microfone" | "vinil" | "onda" | "palheta" | "cassete";
export type FigurinhaCena = { tipo: TipoFigurinha; x: number; y: number; rot?: number; tam?: number; z?: number };
export type MusicaCena = { estilo: EstiloMusica; x: number; y: number; escala: number; rot: number; z?: number };
export type Cena = {
  fundo: Fundo;
  musica: MusicaCena | null;
  textos: TextoCena[];
  figurinhas: FigurinhaCena[];
  /** Enquete ou contagem de verdade (votos e relógio no visualizador); posição em unidades 1080 × 1920. */
  interativo?: Interativo | null;
};

export const FUNDOS: Fundo[] = ["gradiente", "desfocado", "marca", "foto"];
export const ROTULO_ESTILO = ["Capa", "Disco", "Mini player", "Cartão com onda"] as const;
export const ROTULO_FUNDO: Record<Fundo, string> = { gradiente: "Gradiente da capa", desfocado: "Capa desfocada", marca: "Marinho da marca", foto: "Sua foto" };

/** Elementos de música em traço fino: `tam` é a largura em cqw; nas figurinhas da marca, `tam` multiplica o tamanho. */
export const ELEMENTOS: readonly TipoFigurinha[] = ["fone", "microfone", "vinil", "onda", "palheta", "cassete"];
export const ehElemento = (t: TipoFigurinha) => ELEMENTOS.includes(t);

export const CENA_INICIAL: Cena = { fundo: "gradiente", musica: { estilo: 0, x: 50, y: 46, escala: 1, rot: 0 }, textos: [], figurinhas: [] };

/** Os 6 modelos para artistas (#443 item 5): cenas prontas e editáveis. */
export const MODELOS: { id: string; nome: string; cena: Cena }[] = [
  {
    id: "lancamento",
    nome: "Lançamento",
    cena: {
      fundo: "marca",
      musica: { estilo: 0, x: 50, y: 50, escala: 0.92, rot: 0 },
      textos: [
        { t: "Novo single", estilo: "mono", x: 50, y: 13, tam: 4, cor: "#e89a3c" },
        { t: "Sexta, 00h", estilo: "fino", x: 50, y: 84, tam: 9 },
      ],
      figurinhas: [],
    },
  },
  {
    id: "tocando",
    nome: "Tocando agora",
    cena: { fundo: "desfocado", musica: { estilo: 2, x: 50, y: 56, escala: 1, rot: 0 }, textos: [{ t: "tocando agora", estilo: "mono", x: 50, y: 44, tam: 3.6 }], figurinhas: [{ tipo: "onda", x: 50, y: 30, tam: 16 }] },
  },
  {
    id: "contagem",
    nome: "Contagem regressiva",
    cena: {
      fundo: "gradiente",
      musica: { estilo: 3, x: 50, y: 70, escala: 0.9, rot: 0 },
      textos: [{ t: "Falta pouco", estilo: "forte", x: 50, y: 18, tam: 12 }],
      figurinhas: [],
      // A contagem de verdade (relógio no visualizador) entra ao aplicar o modelo: `contagemDoModelo`.
    },
  },
  {
    id: "bastidores",
    nome: "Bastidores",
    cena: {
      fundo: "foto",
      musica: { estilo: 2, x: 50, y: 86, escala: 0.9, rot: 0 },
      textos: [{ t: "bastidores", estilo: "fino", x: 8, y: 12, tam: 13, alinhar: "esq" }, { t: "gravando o disco novo", estilo: "mono", x: 8, y: 20, tam: 3.2, alinhar: "esq" }],
      figurinhas: [{ tipo: "microfone", x: 84, y: 14, tam: 12 }],
    },
  },
  {
    id: "turne",
    nome: "Em turnê",
    cena: {
      fundo: "marca",
      musica: { estilo: 1, x: 70, y: 26, escala: 0.6, rot: 0 },
      textos: [
        { t: "Em\nturnê", estilo: "forte", x: 8, y: 22, tam: 16, alinhar: "esq", cor: "#e89a3c" },
        { t: "12 jan · sua cidade\n19 jan · sua cidade\n26 jan · sua cidade", estilo: "mono", x: 8, y: 62, tam: 3.4, alinhar: "esq" },
      ],
      figurinhas: [{ tipo: "ouca", x: 50, y: 86, tam: 1 }],
    },
  },
  {
    id: "obrigado",
    nome: "Obrigado",
    cena: {
      fundo: "gradiente",
      musica: { estilo: 1, x: 50, y: 64, escala: 0.7, rot: 0 },
      textos: [{ t: "obrigado", estilo: "fino", x: 50, y: 20, tam: 17 }, { t: "por cada play", estilo: "limpo", x: 50, y: 30, tam: 5 }],
      figurinhas: [],
    },
  },
];

/** Próximo fundo ao tocar: "foto" só entra quando há foto escolhida. */
export function proximoFundo(atual: Fundo, temFoto: boolean): Fundo {
  const lista = temFoto ? FUNDOS : FUNDOS.filter((f) => f !== "foto");
  const i = lista.indexOf(atual);
  return lista[(i + 1) % lista.length]!;
}

export const proximoEstilo = (e: EstiloMusica): EstiloMusica => ((e + 1) % 4) as EstiloMusica;

/** Distância (em % do palco) em que o centro do item gruda na linha de centro. */
export const ENCAIXE = 2.2;
/** Margem segura das bordas (em %), mostrada como guia ao arrastar. */
export const MARGEM_SEGURA = 6;

/** Encaixe magnético no centro horizontal e vertical: devolve a posição final e em quais linhas grudou. */
export function encaixar(x: number, y: number): { x: number; y: number; cx: boolean; cy: boolean } {
  const cx = Math.abs(x - 50) <= ENCAIXE;
  const cy = Math.abs(y - 50) <= ENCAIXE;
  return { x: cx ? 50 : x, y: cy ? 50 : y, cx, cy };
}

/** Ponto do dedo (em % do palco) sobre a lixeira: faixa de baixo, perto do centro. */
export function sobreLixeira(xDedo: number, yDedo: number): boolean {
  return yDedo >= 86 && Math.abs(xDedo - 50) <= 18;
}

/** Mantém o centro do item dentro do palco (ele pode sair um pouco, mas não sumir). */
export const limitarPosicao = (v: number) => Math.min(98, Math.max(2, v));

/** Escala/tamanho dentro de um intervalo (pinça). */
export const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Pinça (#498): 40 % a 200 % do tamanho base de cada tipo. Música, enquete/contagem e figurinhas de marca usam escala
 * (base 1); figurinhas de elemento, lado em cqw (base 16, o tamanho com que entram). Textos ficam fora: o tamanho é a
 * fonte escolhida por estilo (2–32 cqw).
 */
export const PINCA = { min: 0.4, max: 2 } as const;
export const BASE_ELEMENTO = 16;
export type TipoPinca = "escala" | "elemento" | "texto";
export function limitarPinca(tipo: TipoPinca, v: number): number {
  if (tipo === "texto") return limitar(v, 2, 32);
  const base = tipo === "elemento" ? BASE_ELEMENTO : 1;
  return limitar(v, base * PINCA.min, base * PINCA.max);
}

/** Camadas padrão (sem `z`): figurinhas 1, música 2, enquete/contagem 4 (fixa), textos 3. */
export const CAMADA = { figurinha: 1, musica: 2, texto: 3, interativo: 4 } as const;

/** Maior camada em uso, contando as padrão de cada tipo (item novo ou segurado vai acima dela). */
export function camadaMaxima(c: Cena): number {
  return Math.max(
    0,
    c.musica ? (c.musica.z ?? CAMADA.musica) : 0,
    c.interativo ? CAMADA.interativo : 0,
    ...c.textos.map((t) => t.z ?? CAMADA.texto),
    ...c.figurinhas.map((f) => f.z ?? CAMADA.figurinha),
  );
}

/** Texto do story para leitores de tela, busca e o cartão: os textos de cima para baixo. */
export function resumoDaCena(c: Cena, max = 280): string | null {
  const s = [...c.textos]
    .sort((a, b) => a.y - b.y)
    .map((t) => t.t.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(" · ");
  if (!s) return null;
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** Início do trecho do story: um quarto da faixa (perto do refrão), no máx. 45 s; sem duração, o começo. */
export function inicioSugerido(duracao: number | null | undefined): number {
  if (!duracao || duracao <= 30) return 0;
  return Math.min(45, Math.floor(duracao / 4));
}

/** Posição da contagem do modelo "Contagem regressiva" (unidades 1080 × 1920): entre o título e a música. */
export const POSICAO_CONTAGEM_MODELO = { x: 540, y: 744 } as const;

/** Cores do conteúdo do story (pixels da imagem, iguais em qualquer tema): espelham os tokens da marca em app/globals.css. */
export const COR_STORY = { marinho: "#00112a", marinho2: "#07090f", ambar: "#e89a3c", branco: "#ffffff" } as const;
/** Opacidade da marca-d'água (posição fixa, canto de baixo à esquerda). */
export const MARCA_DAGUA = { x: 5, base: 4, largura: 17, opacidade: 0.45 } as const;
