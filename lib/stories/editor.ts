/**
 * Editor visual de story (#249, fatia 1): palco 9:16 em unidades de exportação (1080 × 1920), fundos e textos.
 * O que aparece na tela é desenhado igual no canvas ao publicar (mesmas medidas e quebras de linha).
 * Cores aqui são conteúdo do story (pixels da imagem), não cores da interface: espelham os tokens de app/globals.css.
 */

export const LARGURA = 1080;
export const ALTURA = 1920;
/** Imagem gerada pelo editor: o visualizador a mostra em tela cheia, sem repetir o texto. */
export function ehImagemDoEditor(w: number, h: number): boolean {
  return w === LARGURA && h === ALTURA;
}

export type Fundo = { id: string; nome: string; cores: readonly string[] };

/** 3 tons dos temas (Original, Grafite, Azul On) e 5 gradientes da marca. A cor da capa da faixa chega na fatia 3. */
export const FUNDOS: readonly Fundo[] = [
  { id: "original", nome: "Marinho", cores: ["#00112a"] },
  { id: "grafite", nome: "Grafite", cores: ["#141416"] },
  { id: "azul", nome: "Azul On", cores: ["#071a3d"] },
  { id: "noite-ambar", nome: "Noite âmbar", cores: ["#00112a", "#062244", "#e89a3c"] },
  { id: "por-do-sol", nome: "Pôr do sol", cores: ["#f4b562", "#e89a3c", "#7a2e5c"] },
  { id: "azul-on", nome: "Azul elétrico", cores: ["#071a3d", "#0d2c63", "#5aa9ff"] },
  { id: "brasa", nome: "Brasa", cores: ["#141416", "#3a2414", "#c8732a"] },
  { id: "aurora", nome: "Aurora", cores: ["#062244", "#0d3b4f", "#4cd9a0"] },
];

export function cssDoFundo(f: Fundo): string {
  return f.cores.length === 1 ? f.cores[0] : `linear-gradient(180deg, ${f.cores.join(", ")})`;
}

/** Índice circular (deslizar além do último volta ao primeiro). */
export function girarIndice(i: number, delta: number, n: number): number {
  return (((i + delta) % n) + n) % n;
}

export type EstiloTexto = "classica" | "forte" | "maquina";
export const ESTILOS: readonly { id: EstiloTexto; nome: string; peso: number; mono: boolean; caixaAlta: boolean }[] = [
  { id: "classica", nome: "Clássica", peso: 600, mono: false, caixaAlta: false },
  { id: "forte", nome: "Forte", peso: 900, mono: false, caixaAlta: true },
  { id: "maquina", nome: "Máquina", peso: 500, mono: true, caixaAlta: false },
];

export const CORES_TEXTO: readonly { cor: string; nome: string }[] = [
  { cor: "#ffffff", nome: "Branco" },
  { cor: "#00112a", nome: "Marinho" },
  { cor: "#e89a3c", nome: "Âmbar" },
  { cor: "#f4b562", nome: "Âmbar claro" },
  { cor: "#5aa9ff", nome: "Azul" },
  { cor: "#4cd9a0", nome: "Verde" },
  { cor: "#ff8fb1", nome: "Rosa" },
];

export type Alinhamento = "center" | "left" | "right";
export const ALINHAMENTOS: readonly Alinhamento[] = ["center", "left", "right"];

export type TextoStory = {
  id: string;
  texto: string;
  /** Centro, em unidades do palco. */
  x: number;
  y: number;
  escala: number;
  /** Radianos. */
  rotacao: number;
  estilo: EstiloTexto;
  cor: string;
  alinhamento: Alinhamento;
  destaque: boolean;
};

export const TAMANHO_BASE = 72;
export const ALTURA_LINHA = 1.25;
export const LARGURA_MAX_TEXTO = 860;
export const PADDING_DESTAQUE = { x: 22, y: 8 };
export const ESCALA_MIN = 0.4;
export const ESCALA_MAX = 4;

export function limitarEscala(e: number): number {
  return Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, e));
}

export function estiloDe(id: EstiloTexto) {
  return ESTILOS.find((e) => e.id === id) ?? ESTILOS[0];
}

/** `font` do canvas (e do CSS) para o estilo, com as famílias já resolvidas. */
export function fonteCanvas(estilo: EstiloTexto, familias: { sans: string; mono: string }): string {
  const e = estiloDe(estilo);
  return `${e.peso} ${TAMANHO_BASE}px ${e.mono ? familias.mono : familias.sans}`;
}

export function textoExibido(t: Pick<TextoStory, "texto" | "estilo">): string {
  return estiloDe(t.estilo).caixaAlta ? t.texto.toLocaleUpperCase("pt-BR") : t.texto;
}

/** Quebra por palavras para caber em `max` (as quebras do usuário ficam); palavra maior que a linha fica sozinha. */
export function quebrarLinhas(texto: string, medir: (s: string) => number, max = LARGURA_MAX_TEXTO): string[] {
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    const palavras = paragrafo.split(/ +/).filter(Boolean);
    if (palavras.length === 0) {
      linhas.push("");
      continue;
    }
    let atual = palavras[0];
    for (const p of palavras.slice(1)) {
      const tentativa = `${atual} ${p}`;
      if (medir(tentativa) <= max) atual = tentativa;
      else {
        linhas.push(atual);
        atual = p;
      }
    }
    linhas.push(atual);
  }
  return linhas;
}

export type Linha = { texto: string; largura: number; x: number; y: number };
export type Bloco = { linhas: Linha[]; largura: number; altura: number };

/** Posição de cada linha relativa ao centro do texto (mesma conta na tela e no canvas). */
export function montarBloco(texto: string, alinhamento: Alinhamento, medir: (s: string) => number): Bloco {
  const brutas = quebrarLinhas(texto, medir);
  const larguras = brutas.map((l) => medir(l));
  const largura = Math.max(0, ...larguras);
  const passo = TAMANHO_BASE * ALTURA_LINHA;
  const altura = brutas.length * passo;
  const linhas = brutas.map((l, i) => {
    const w = larguras[i];
    const x = alinhamento === "left" ? -largura / 2 : alinhamento === "right" ? largura / 2 - w : -w / 2;
    return { texto: l, largura: w, x, y: -altura / 2 + i * passo };
  });
  return { linhas, largura, altura };
}

/** Cor do texto sobre o destaque: marinho em cores claras, branco nas escuras. */
export function corSobre(fundo: string): string {
  const n = parseInt(fundo.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? "#00112a" : "#ffffff";
}

type Ponto = { x: number; y: number };

/** Pinça e giro com dois dedos: escala e rotação novas a partir do início do gesto. */
export function gestoDoisDedos(inicio: [Ponto, Ponto], atual: [Ponto, Ponto], base: { escala: number; rotacao: number }) {
  const dist = (a: Ponto, b: Ponto) => Math.hypot(b.x - a.x, b.y - a.y);
  const ang = (a: Ponto, b: Ponto) => Math.atan2(b.y - a.y, b.x - a.x);
  const d0 = dist(...inicio);
  const fator = d0 > 0 ? dist(...atual) / d0 : 1;
  return { escala: limitarEscala(base.escala * fator), rotacao: base.rotacao + ang(...atual) - ang(...inicio) };
}

/** Soltar o texto na faixa de baixo do palco apaga (lixeira). */
export const ZONA_LIXEIRA = 0.86;
export function naLixeira(yPalco: number): boolean {
  return yPalco >= ALTURA * ZONA_LIXEIRA;
}

/** Texto do story para leitores de tela, busca e o cartão: os textos do palco, de cima para baixo. */
export function resumoDosTextos(textos: readonly Pick<TextoStory, "texto" | "y">[], max = 280): string | null {
  const s = [...textos]
    .sort((a, b) => a.y - b.y)
    .map((t) => t.texto.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join(" · ");
  if (!s) return null;
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
}

/* ---------- Fatia 2: foto da galeria com filtros ---------- */

export type FiltroId = "original" | "pb" | "quente" | "frio" | "vintage";

/**
 * Filtros como matriz de cor 4 × 5 (formato do `feColorMatrix` do SVG, deslocamentos em 0–1): a mesma matriz pinta a
 * prévia (CSS `filter: url(#…)`) e os pixels do canvas ao publicar, então a imagem final é igual à tela em todo navegador.
 */
export const FILTROS: readonly { id: FiltroId; nome: string; matriz: readonly number[] }[] = [
  { id: "original", nome: "Original", matriz: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0] },
  {
    id: "pb",
    nome: "P&B",
    matriz: [0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 1, 0],
  },
  { id: "quente", nome: "Quente", matriz: [1.08, 0, 0, 0, 0.03, 0, 1.02, 0, 0, 0.01, 0, 0, 0.86, 0, 0, 0, 0, 0, 1, 0] },
  { id: "frio", nome: "Frio", matriz: [0.9, 0, 0, 0, 0, 0, 1, 0, 0, 0.01, 0, 0, 1.1, 0, 0.04, 0, 0, 0, 1, 0] },
  {
    id: "vintage",
    nome: "Vintage",
    // 60% sépia + 40% original, contraste 0,88 e pretos levantados (+0,06).
    matriz: [0.5595, 0.406, 0.0998, 0, 0.06, 0.1843, 0.7142, 0.0887, 0, 0.06, 0.1436, 0.282, 0.4212, 0, 0.06, 0, 0, 0, 1, 0],
  },
];

export function filtroDe(id: FiltroId) {
  return FILTROS.find((f) => f.id === id) ?? FILTROS[0];
}

/** Aplica a matriz nos pixels RGBA (no lugar). Pixels transparentes ficam como estão. */
export function aplicarMatriz(px: Uint8ClampedArray, m: readonly number[]): void {
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a === 0) continue;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    px[i] = m[0] * r + m[1] * g + m[2] * b + m[3] * a + m[4] * 255;
    px[i + 1] = m[5] * r + m[6] * g + m[7] * b + m[8] * a + m[9] * 255;
    px[i + 2] = m[10] * r + m[11] * g + m[12] * b + m[13] * a + m[14] * 255;
  }
}

export type FotoStory = {
  /** Centro, em unidades do palco. */
  x: number;
  y: number;
  /** Tamanho com escala 1 (a foto inteira cabe no palco). */
  largura: number;
  altura: number;
  escala: number;
  rotacao: number;
  filtro: FiltroId;
};

/** Foto nova: inteira no palco (o fundo aparece nas sobras), centrada; pinça amplia até cobrir. */
export function fotoInicial(w: number, h: number): FotoStory {
  const s = w > 0 && h > 0 ? Math.min(LARGURA / w, ALTURA / h) : 1;
  return { x: LARGURA / 2, y: ALTURA / 2, largura: w * s, altura: h * s, escala: 1, rotacao: 0, filtro: "original" };
}

/** Fotos da galeria aceitas no editor (lidas só no aparelho; o que sobe é o WebP do palco). */
export const MAX_FOTO_ORIGINAL_BYTES = 30_000_000;

/* ---------- Fatia 3: figurinha de música ---------- */

export type EstiloFigurinha = "card" | "compacto" | "vinil";
export const ESTILOS_FIGURINHA: readonly EstiloFigurinha[] = ["card", "compacto", "vinil"];
export const NOME_ESTILO_FIGURINHA: Record<EstiloFigurinha, string> = { card: "cartão", compacto: "barra", vinil: "vinil" };

export type FaixaDoEditor = { id: string; title: string; artistName: string; durationSec: number | null; hasCover: boolean };

export type FigurinhaMusica = {
  faixa: FaixaDoEditor;
  /** Início do trecho de 15 s, em segundos inteiros. */
  inicio: number;
  estilo: EstiloFigurinha;
  x: number;
  y: number;
  escala: number;
  rotacao: number;
};

/** Caixa da figurinha (unidades do palco), centrada em (x, y). */
export function tamanhoFigurinha(estilo: EstiloFigurinha): { largura: number; altura: number } {
  if (estilo === "card") return { largura: 720, altura: 232 };
  if (estilo === "compacto") return { largura: 680, altura: 112 };
  return { largura: 640, altura: 600 };
}

export function figurinhaNova(faixa: FaixaDoEditor, inicio: number): FigurinhaMusica {
  return { faixa, inicio, estilo: "card", x: LARGURA / 2, y: Math.round(ALTURA * 0.64), escala: 1, rotacao: 0 };
}

export function proximoEstiloFigurinha(e: EstiloFigurinha): EstiloFigurinha {
  return ESTILOS_FIGURINHA[(ESTILOS_FIGURINHA.indexOf(e) + 1) % ESTILOS_FIGURINHA.length];
}

/** Corta com reticências para caber em `max` (medida da fonte real). */
export function truncar(texto: string, max: number, medir: (s: string) => number): string {
  if (medir(texto) <= max) return texto;
  let s = texto;
  while (s.length > 1 && medir(`${s.trimEnd()}…`) > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Cor média dos pixels visíveis, em #rrggbb (fundo "cor da capa"). */
export function corMedia(px: Uint8ClampedArray): string {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    r += px[i];
    g += px[i + 1];
    b += px[i + 2];
    n++;
  }
  if (!n) return "#00112a";
  const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Escurece uma cor #rrggbb (fator 0–1 do quanto manter). */
export function escurecer(hex: string, fator: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = (v: number) => Math.round(v * fator).toString(16).padStart(2, "0");
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

/** Fundo "Cor da capa": a cor da capa no alto, escurecendo para baixo (o texto branco segue legível). */
export function fundoDaCapa(cores: readonly [string, string]): Fundo {
  return { id: "capa", nome: "Cor da capa", cores };
}

/* ---------- Fatia 4: figurinhas da marca (as mesmas dos comentários) ---------- */

export type VarianteSelo = "contorno" | "cheio";
export type SeloStory = { id: string; texto: string; variante: VarianteSelo; x: number; y: number; escala: number; rotacao: number };

export const TAMANHO_SELO = 64;
export const PADDING_SELO = { x: 40, y: 22 };
export const BORDA_SELO = 6;

/** Caixa do selo (pílula) para o texto já medido na fonte do selo. */
export function tamanhoSelo(larguraTexto: number): { largura: number; altura: number } {
  return { largura: Math.ceil(larguraTexto) + PADDING_SELO.x * 2, altura: TAMANHO_SELO + PADDING_SELO.y * 2 };
}

export function seloNovo(id: string, texto: string, n: number): SeloStory {
  // Cada selo novo entra um pouco abaixo do anterior, para não empilhar.
  return { id, texto, variante: "contorno", x: LARGURA / 2, y: Math.round(ALTURA * 0.36 + (n % 5) * 150), escala: 1, rotacao: -0.06 };
}

export const outraVariante = (v: VarianteSelo): VarianteSelo => (v === "contorno" ? "cheio" : "contorno");
