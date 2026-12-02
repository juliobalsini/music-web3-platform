import {
  BORDA_SELO,
  corMedia,
  escurecer,
  TAMANHO_SELO,
  tamanhoFigurinha,
  tamanhoSelo,
  truncar,
  type EstiloFigurinha,
  type FaixaDoEditor,
  type SeloStory,
} from "@/lib/stories/editor";
import { capaGerada } from "@/lib/radio/rules";

/**
 * Figurinha de música (#249, fatia 3) desenhada em canvas: a mesma função pinta a figurinha na tela e na imagem publicada.
 * Cores aqui são conteúdo do story (pixels), espelhando os tokens da marca (marinho, âmbar).
 */
const MARINHO = "#00112a";
const AMBAR = "#e89a3c";

export type CapaCarregada = { imagem: HTMLImageElement | null; cores: [string, string] };

/** Capa da faixa (pelo proxy, com CORS) e a cor média; sem capa ou sem CORS, a arte gerada do app. */
export async function carregarCapa(f: FaixaDoEditor): Promise<CapaCarregada> {
  const g = capaGerada(f.title);
  const gerada: CapaCarregada = { imagem: null, cores: [g.cor, g.cor2] };
  if (!f.hasCover) return gerada;
  try {
    const imagem = new Image();
    imagem.crossOrigin = "anonymous";
    imagem.decoding = "async";
    imagem.src = `/api/tracks/${f.id}/capa`;
    await imagem.decode();
    // Lê 16 × 16 px: além da cor, confirma que a capa não "suja" o canvas (sem CORS a publicação falharia).
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(imagem, 0, 0, 16, 16);
    const cor = corMedia(ctx.getImageData(0, 0, 16, 16).data);
    return { imagem, cores: [cor, escurecer(cor, 0.35)] };
  } catch {
    return gerada;
  }
}

function pintarCapa(ctx: CanvasRenderingContext2D, faixa: FaixaDoEditor, capa: CapaCarregada, x: number, y: number, lado: number, raio: number) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, lado, lado, raio);
  ctx.clip();
  if (capa.imagem) ctx.drawImage(capa.imagem, x, y, lado, lado);
  else {
    const g = capaGerada(faixa.title);
    const grad = ctx.createLinearGradient(x, y, x + lado, y + lado);
    grad.addColorStop(0, g.cor);
    grad.addColorStop(1, g.cor2);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, lado, lado);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `900 ${Math.round(lado * 0.5)}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim() || "sans-serif"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(g.letra, x + lado / 2, y + lado / 2 + lado * 0.03);
  }
  ctx.restore();
}

/** Três barras do equalizador (marca do player). */
function pintarBarras(ctx: CanvasRenderingContext2D, x: number, yBase: number, altura: number, cor: string) {
  ctx.fillStyle = cor;
  const w = altura * 0.22;
  [0.55, 1, 0.75].forEach((h, i) => {
    ctx.beginPath();
    ctx.roundRect(x + i * w * 1.6, yBase - altura * h, w, altura * h, w / 2);
    ctx.fill();
  });
}

export type ParteFigurinha = "tudo" | "disco" | "rotulo";

/**
 * Desenha a figurinha com o centro em (0, 0), em unidades do palco. No vinil, `disco` e `rotulo` separam o disco (que gira
 * na tela) do nome da faixa; a exportação usa `tudo`.
 */
export function desenharFigurinha(
  ctx: CanvasRenderingContext2D,
  estilo: EstiloFigurinha,
  faixa: FaixaDoEditor,
  capa: CapaCarregada,
  sans: string,
  parte: ParteFigurinha = "tudo",
) {
  const { largura: W, altura: H } = tamanhoFigurinha(estilo);
  const medir = (fonte: string) => (s: string) => {
    ctx.font = fonte;
    return ctx.measureText(s).width;
  };
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  if (estilo === "card") {
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,17,42,0.35)";
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.beginPath();
    ctx.roundRect(-W / 2, -H / 2, W, H, 40);
    ctx.fill();
    ctx.shadowColor = "transparent";
    const lado = H - 48;
    pintarCapa(ctx, faixa, capa, -W / 2 + 24, -H / 2 + 24, lado, 24);
    const x = -W / 2 + 24 + lado + 32;
    const max = W / 2 - x - 32;
    const fTitulo = `600 52px ${sans}`;
    const fArtista = `600 38px ${sans}`;
    ctx.fillStyle = MARINHO;
    const titulo = truncar(faixa.title, max, medir(fTitulo));
    ctx.font = fTitulo;
    ctx.fillText(titulo, x, -30);
    ctx.fillStyle = "rgba(0,17,42,0.68)";
    const artista = truncar(faixa.artistName, max - 56, medir(fArtista));
    ctx.font = fArtista;
    ctx.fillText(artista, x, 34);
    pintarBarras(ctx, W / 2 - 64, H / 2 - 30, 40, AMBAR);
  } else if (estilo === "compacto") {
    ctx.fillStyle = "rgba(0,17,42,0.88)";
    ctx.beginPath();
    ctx.roundRect(-W / 2, -H / 2, W, H, H / 2);
    ctx.fill();
    const lado = H - 24;
    pintarCapa(ctx, faixa, capa, -W / 2 + 12, -H / 2 + 12, lado, lado / 2);
    const x = -W / 2 + 12 + lado + 24;
    const max = W / 2 - x - 80;
    const fonte = `600 38px ${sans}`;
    ctx.fillStyle = "#ffffff";
    const linha = truncar(`${faixa.title} · ${faixa.artistName}`, max, medir(fonte));
    ctx.font = fonte;
    ctx.fillText(linha, x, 2);
    pintarBarras(ctx, W / 2 - 64, 20, 40, AMBAR);
  } else {
    const r = 220;
    const cy = -H / 2 + r;
    if (parte !== "rotulo") {
      ctx.fillStyle = "#0b0b0d";
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 16;
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 3;
      for (let a = r - 18; a > 110; a -= 16) {
        ctx.beginPath();
        ctx.arc(0, cy, a, 0, Math.PI * 2);
        ctx.stroke();
      }
      pintarCapa(ctx, faixa, capa, -96, cy - 96, 192, 96);
      ctx.fillStyle = "#0b0b0d";
      ctx.beginPath();
      ctx.arc(0, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (parte !== "disco") {
      const fTitulo = `600 44px ${sans}`;
      const fArtista = `600 34px ${sans}`;
      const max = W - 64;
      const titulo = truncar(faixa.title, max, medir(fTitulo));
      const artista = truncar(faixa.artistName, max, medir(fArtista));
      const w = Math.max(medir(fTitulo)(titulo), medir(fArtista)(artista)) + 64;
      const topo = cy + r + 20;
      const alt = H / 2 - topo;
      ctx.fillStyle = "rgba(0,17,42,0.88)";
      ctx.beginPath();
      ctx.roundRect(-w / 2, topo, w, alt, 28);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = fTitulo;
      ctx.fillText(titulo, 0, topo + alt * 0.33);
      ctx.fillStyle = AMBAR;
      ctx.font = fArtista;
      ctx.fillText(artista, 0, topo + alt * 0.7);
    }
  }
  ctx.restore();
}

/** Fonte dos selos da marca (mesmo peso na tela e no canvas). */
export const fonteSelo = (sans: string) => `900 ${TAMANHO_SELO}px ${sans}`;

/** Selo da marca (como nos comentários): pílula âmbar, contorno ou cheia, centrada em (0, 0). */
export function desenharSelo(ctx: CanvasRenderingContext2D, selo: Pick<SeloStory, "texto" | "variante">, sans: string) {
  ctx.save();
  ctx.font = fonteSelo(sans);
  const { largura: W, altura: H } = tamanhoSelo(ctx.measureText(selo.texto).width);
  ctx.beginPath();
  ctx.roundRect(-W / 2, -H / 2, W, H, H / 2);
  ctx.fillStyle = selo.variante === "cheio" ? AMBAR : "rgba(0,17,42,0.85)";
  ctx.fill();
  if (selo.variante === "contorno") {
    ctx.lineWidth = BORDA_SELO;
    ctx.strokeStyle = AMBAR;
    ctx.stroke();
  }
  ctx.fillStyle = selo.variante === "cheio" ? MARINHO : AMBAR;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(selo.texto, 0, 4);
  ctx.restore();
}
