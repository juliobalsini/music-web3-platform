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
  temDestaque,
  textoExibido,
  type FotoStory,
  type Fundo,
  type TextoStory,
} from "@/lib/stories/editor";
import type { Posicao } from "@/lib/stories/figurinhas";
import { MAX_IMAGEM_BYTES } from "@/lib/stories/rules";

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
    ["600", "700", "800", "900"]
      .map((p) => document.fonts.load(`${p} ${TAMANHO_BASE}px ${f.sans}`))
      .concat(document.fonts.load(`500 ${TAMANHO_BASE}px ${f.mono}`), document.fonts.load(`700 ${TAMANHO_BASE}px ${f.mono}`)),
  ).catch(() => undefined);
}

/* ---------- Figurinhas: o SVG da tela vira imagem (#387) ---------- */

const semAspas = (s: string) => s.split(",")[0].trim().replace(/^['"]|['"]$/g, "");

function paraDataUrl(blob: Blob): Promise<string> {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => erro(r.error);
    r.readAsDataURL(blob);
  });
}

let cssFontes: Promise<string> | null = null;
/**
 * `@font-face` da Geist e da Geist Mono com o arquivo embutido: SVG que vira imagem não enxerga as fontes da página nem
 * carrega endereço externo. Lido das regras que o next/font já pôs na página; se falhar, a figurinha usa a fonte do sistema.
 */
function fontesEmbutidas(): Promise<string> {
  cssFontes ??= (async () => {
    const f = familias();
    const nomes = new Set([semAspas(f.sans), semAspas(f.mono)]);
    const regras: { familia: string; url: string; peso: string; faixa: string }[] = [];
    for (const folha of Array.from(document.styleSheets)) {
      let lista: CSSRuleList;
      try {
        lista = folha.cssRules;
      } catch {
        continue;
      }
      for (const r of Array.from(lista)) {
        if (!(r instanceof CSSFontFaceRule)) continue;
        const familia = semAspas(r.style.getPropertyValue("font-family"));
        const url = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(r.style.getPropertyValue("src"))?.[1];
        if (!nomes.has(familia) || !url) continue;
        regras.push({
          familia,
          url: new URL(url, folha.href ?? location.href).href,
          peso: r.style.getPropertyValue("font-weight") || "100 900",
          faixa: r.style.getPropertyValue("unicode-range"),
        });
      }
    }
    const css = await Promise.all(
      regras.map(async (r) => {
        const dados = await paraDataUrl(await (await fetch(r.url)).blob());
        return `@font-face{font-family:'${r.familia}';src:url(${dados});font-weight:${r.peso};font-style:normal;${r.faixa ? `unicode-range:${r.faixa};` : ""}}`;
      }),
    );
    return css.join("");
  })().catch(() => "");
  return cssFontes;
}

/** Item do palco desenhado a partir do SVG da tela, com a caixa (unidades do palco) em escala 1. */
export type CamadaSvg = Posicao & { svg: SVGSVGElement; largura: number; altura: number };
type CamadaPronta = Posicao & { imagem: HTMLImageElement; largura: number; altura: number };

/** Serializa o SVG da tela (as mesmas marcações) com as fontes resolvidas e embutidas e o carrega como imagem. */
async function rasterizar(c: CamadaSvg, css: string): Promise<CamadaPronta> {
  const f = familias();
  const copia = c.svg.cloneNode(true) as SVGSVGElement;
  copia.removeAttribute("style");
  copia.removeAttribute("class");
  copia.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // Resolução da imagem: o tamanho em que ela vai ser desenhada (escala incluída), para não borrar.
  const nitidez = Math.min(4, Math.max(1, c.escala));
  copia.setAttribute("width", String(Math.round(c.largura * nitidez)));
  copia.setAttribute("height", String(Math.round(c.altura * nitidez)));
  if (css) {
    const estilo = document.createElementNS("http://www.w3.org/2000/svg", "style");
    estilo.textContent = css;
    copia.insertBefore(estilo, copia.firstChild);
  }
  const marcacao = new XMLSerializer()
    .serializeToString(copia)
    .replaceAll("var(--font-geist-sans)", f.sans.replaceAll('"', "'"))
    .replaceAll("var(--font-geist-mono)", f.mono.replaceAll('"', "'"));
  const imagem = new Image();
  imagem.decoding = "async";
  imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(marcacao)}`;
  await imagem.decode();
  return { ...c, imagem };
}

/* ---------- Palco ---------- */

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

/** Sombra curta das figurinhas (a mesma do `drop-shadow` da tela, em unidades do palco). */
export const SOMBRA_FIGURINHA = { y: 18, desfoque: 40, cor: "rgba(0,0,0,0.22)" } as const;

function pintarCamada(ctx: CanvasRenderingContext2D, c: CamadaPronta) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.rotacao);
  ctx.scale(c.escala, c.escala);
  ctx.shadowColor = SOMBRA_FIGURINHA.cor;
  ctx.shadowBlur = SOMBRA_FIGURINHA.desfoque;
  ctx.shadowOffsetY = SOMBRA_FIGURINHA.y;
  ctx.drawImage(c.imagem, -c.largura / 2, -c.altura / 2, c.largura, c.altura);
  ctx.restore();
}

/** Desenha o palco em 1080 × 1920 (o mesmo layout da tela). */
function desenhar(canvas: HTMLCanvasElement, fundo: Fundo, textos: readonly TextoStory[], foto: FotoParaDesenhar | null, camadas: readonly CamadaPronta[]) {
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const ctx = canvas.getContext("2d")!;
  pintarFundo(ctx, fundo);
  if (foto) pintarFoto(ctx, foto);
  for (const c of camadas) pintarCamada(ctx, c);
  const fam = familias();
  for (const t of textos) {
    if (!t.texto.trim()) continue;
    const fonte = fonteCanvas(t.estilo, fam);
    const bloco = montarBloco(textoExibido(t), t.alinhamento, medirCom(fonte));
    const destaque = temDestaque(t);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rotacao);
    ctx.scale(t.escala, t.escala);
    ctx.font = fonte;
    ctx.textBaseline = "middle";
    const passo = bloco.altura / Math.max(1, bloco.linhas.length);
    for (const l of bloco.linhas) {
      if (destaque && l.texto) {
        ctx.fillStyle = t.cor;
        ctx.beginPath();
        ctx.roundRect(l.x - PADDING_DESTAQUE.x, l.y - PADDING_DESTAQUE.y, l.largura + PADDING_DESTAQUE.x * 2, passo + PADDING_DESTAQUE.y * 2, 14);
        ctx.fill();
      }
      ctx.fillStyle = destaque ? corSobre(t.cor) : t.cor;
      ctx.fillText(l.texto, l.x, l.y + passo / 2);
    }
    ctx.restore();
  }
}

/**
 * WebP abaixo do limite de stories (compressão no navegador: a qualidade cai só se precisar, p. ex. com foto).
 * `camadas` (cartão de música e figurinhas) vêm na ordem em que aparecem na tela, de baixo para cima.
 */
export async function exportarWebp(fundo: Fundo, textos: readonly TextoStory[], foto: FotoParaDesenhar | null, camadas: readonly CamadaSvg[]): Promise<File> {
  await carregarFontes();
  const css = camadas.length ? await fontesEmbutidas() : "";
  const prontas = await Promise.all(camadas.map((c) => rasterizar(c, css)));
  const canvas = document.createElement("canvas");
  desenhar(canvas, fundo, textos, foto, prontas);
  for (const q of [0.9, 0.8, 0.65, 0.5, 0.35]) {
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", q));
    if (blob && blob.type === "image/webp" && blob.size <= MAX_IMAGEM_BYTES) return new File([blob], "story.webp", { type: "image/webp" });
  }
  throw new Error("imagem");
}
