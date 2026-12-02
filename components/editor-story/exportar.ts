import {
  aplicarMatriz,
  ALTURA,
  corSobre,
  filtroDe,
  fonteCanvas,
  LARGURA,
  montarBloco,
  PADDING_DESTAQUE,
  TAMANHO_BASE,
  textoExibido,
  type FigurinhaMusica,
  type FotoStory,
  type SeloStory,
  type Fundo,
  type TextoStory,
} from "@/lib/stories/editor";
import { MAX_IMAGEM_BYTES } from "@/lib/stories/rules";

import { desenharFigurinha, desenharSelo, type CapaCarregada } from "./figurinha";

/** Famílias reais das fontes do app (next/font), para o canvas desenhar igual à tela. */
export function familias(): { sans: string; mono: string } {
  const css = getComputedStyle(document.documentElement);
  return {
    sans: css.getPropertyValue("--font-geist-sans").trim() || "sans-serif",
    mono: css.getPropertyValue("--font-geist-mono").trim() || "monospace",
  };
}

let medidor: CanvasRenderingContext2D | null = null;
/** Mede com o mesmo `font` do canvas final. */
export function medirCom(fonte: string): (s: string) => number {
  medidor ??= document.createElement("canvas").getContext("2d");
  return (s) => {
    if (!medidor) return s.length * TAMANHO_BASE * 0.55;
    medidor.font = fonte;
    return medidor.measureText(s).width;
  };
}

/** Garante as fontes carregadas (a mono não é pré-carregada) antes de medir ou exportar. */
export async function carregarFontes(f = familias()) {
  if (!("fonts" in document)) return;
  await Promise.all(
    ["600", "900"].map((p) => document.fonts.load(`${p} ${TAMANHO_BASE}px ${f.sans}`)).concat(document.fonts.load(`500 ${TAMANHO_BASE}px ${f.mono}`)),
  ).catch(() => undefined);
}

function pintarFundo(ctx: CanvasRenderingContext2D, fundo: Fundo) {
  if (fundo.cores.length === 1) ctx.fillStyle = fundo.cores[0];
  else {
    const g = ctx.createLinearGradient(0, 0, 0, ALTURA);
    fundo.cores.forEach((c, i) => g.addColorStop(i / (fundo.cores.length - 1), c));
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, LARGURA, ALTURA);
}

export type FotoParaDesenhar = FotoStory & { imagem: CanvasImageSource };
export type MusicaParaDesenhar = { figurinha: FigurinhaMusica; capa: CapaCarregada };

/** Foto numa camada própria: posição, escala e giro como na tela; o filtro mexe só nos pixels dela. */
function pintarFoto(ctx: CanvasRenderingContext2D, f: FotoParaDesenhar) {
  const camada = document.createElement("canvas");
  camada.width = LARGURA;
  camada.height = ALTURA;
  const c = camada.getContext("2d", { willReadFrequently: true })!;
  c.imageSmoothingQuality = "high";
  c.translate(f.x, f.y);
  c.rotate(f.rotacao);
  c.scale(f.escala, f.escala);
  c.drawImage(f.imagem, -f.largura / 2, -f.altura / 2, f.largura, f.altura);
  if (f.filtro !== "original") {
    const dados = c.getImageData(0, 0, LARGURA, ALTURA);
    aplicarMatriz(dados.data, filtroDe(f.filtro).matriz);
    c.putImageData(dados, 0, 0);
  }
  ctx.drawImage(camada, 0, 0);
}

/** Desenha o palco em 1080 × 1920 (o mesmo layout da tela). */
export function desenhar(
  canvas: HTMLCanvasElement,
  fundo: Fundo,
  textos: readonly TextoStory[],
  foto: FotoParaDesenhar | null = null,
  musica: MusicaParaDesenhar | null = null,
  selos: readonly SeloStory[] = [],
) {
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const ctx = canvas.getContext("2d")!;
  pintarFundo(ctx, fundo);
  if (foto) pintarFoto(ctx, foto);
  const fam = familias();
  if (musica) {
    const f = musica.figurinha;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rotacao);
    ctx.scale(f.escala, f.escala);
    desenharFigurinha(ctx, f.estilo, f.faixa, musica.capa, fam.sans);
    ctx.restore();
  }
  for (const s of selos) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rotacao);
    ctx.scale(s.escala, s.escala);
    desenharSelo(ctx, s, fam.sans);
    ctx.restore();
  }
  for (const t of textos) {
    if (!t.texto.trim()) continue;
    const fonte = fonteCanvas(t.estilo, fam);
    const bloco = montarBloco(textoExibido(t), t.alinhamento, medirCom(fonte));
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotacao);
    ctx.scale(t.escala, t.escala);
    ctx.font = fonte;
    ctx.textBaseline = "middle";
    const passo = bloco.altura / Math.max(1, bloco.linhas.length);
    for (const l of bloco.linhas) {
      if (t.destaque && l.texto) {
        ctx.fillStyle = t.cor;
        ctx.beginPath();
        ctx.roundRect(l.x - PADDING_DESTAQUE.x, l.y - PADDING_DESTAQUE.y, l.largura + PADDING_DESTAQUE.x * 2, passo + PADDING_DESTAQUE.y * 2, 14);
        ctx.fill();
      }
      ctx.fillStyle = t.destaque ? corSobre(t.cor) : t.cor;
      ctx.fillText(l.texto, l.x, l.y + passo / 2);
    }
    ctx.restore();
  }
}

/** WebP abaixo do limite de stories (compressão no navegador: a qualidade cai só se precisar, p. ex. com foto). */
export async function exportarWebp(
  fundo: Fundo,
  textos: readonly TextoStory[],
  foto: FotoParaDesenhar | null = null,
  musica: MusicaParaDesenhar | null = null,
  selos: readonly SeloStory[] = [],
): Promise<File> {
  await carregarFontes();
  const canvas = document.createElement("canvas");
  desenhar(canvas, fundo, textos, foto, musica, selos);
  for (const q of [0.9, 0.8, 0.65, 0.5, 0.35]) {
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", q));
    if (blob && blob.type === "image/webp" && blob.size <= MAX_IMAGEM_BYTES) return new File([blob], "story.webp", { type: "image/webp" });
  }
  throw new Error("imagem");
}
