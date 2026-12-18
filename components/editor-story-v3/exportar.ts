// Exporta a cena do editor v3 (#443) em 1080 × 1920: o canvas desenha o mesmo layout do palco (medidas em cqw;
// 1 cqw = 10,8 px). Publicar usa WebP (≤ 1,5 MB; enquete/contagem ficam fora porque o visualizador as desenha por
// cima, com votos e relógio); "Instagram" usa PNG com tudo, inclusive a marca-d'água.

import { capaSvgInterno } from "@/lib/radio/capa-svg";
import { ALTURA, LARGURA } from "@/lib/stories/editor";
import { caixaInterativo } from "@/lib/stories/interativos";
import { MAX_IMAGEM_BYTES } from "@/lib/stories/rules";
import { COR_STORY as C, ehElemento, MARCA_DAGUA, type Cena, type EstiloTexto, type FigurinhaCena, type MusicaCena, type TextoCena } from "@/lib/stories/cena-v3";

import { carregarCapa } from "./capa";
import { BARRAS, coresDoFundo, type FaixaStory } from "./palco";
import { carregarFontes, familias, fontesEmbutidas, rasterizar, type CamadaSvg } from "./svg-imagem";

const U = LARGURA / 100;
type Ctx = CanvasRenderingContext2D;
type Fam = { sans: string; mono: string };

function imagem(src: string): Promise<HTMLImageElement> {
  const i = new Image();
  i.decoding = "async";
  i.src = src;
  return i.decode().then(() => i);
}

/** Capa (real pelo proxy com CORS, ou a arte gerada do app) como imagem quadrada, e as 2 cores do gradiente. */
export async function capaParaDesenhar(f: FaixaStory): Promise<{ img: HTMLImageElement; cores: [string, string] | null }> {
  const c = await carregarCapa(f);
  if (c.dataUrl) return { img: await imagem(c.dataUrl), cores: c.cores };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${capaSvgInterno(f.title, "e")}</svg>`;
  return { img: await imagem(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), cores: null };
}

function retangulo(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function cobrir(ctx: Ctx, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  const k = Math.max(w / iw, h / ih);
  ctx.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
}

function capaEm(ctx: Ctx, capa: HTMLImageElement, x: number, y: number, lado: number, raio: number) {
  ctx.save();
  retangulo(ctx, x, y, lado, lado, raio);
  ctx.clip();
  cobrir(ctx, capa, x, y, lado, lado);
  ctx.restore();
}

function sombra(ctx: Ctx, y: number, blur: number, cor: string) {
  ctx.shadowColor = cor;
  ctx.shadowBlur = blur * U;
  ctx.shadowOffsetY = y * U;
}
const semSombra = (ctx: Ctx) => {
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
};

/** Corta com "…" para caber em `max` px. */
function caber(ctx: Ctx, s: string, max: number): string {
  if (ctx.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function espacamento(ctx: Ctx, em: number, px: number) {
  if ("letterSpacing" in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${em * px}px`;
}

/* ---------- Fundo ---------- */

function pintarFundo(ctx: Ctx, cena: Cena, faixa: FaixaStory | null, capa: HTMLImageElement | null, cores: [string, string] | null, foto: HTMLImageElement | null) {
  const W = LARGURA;
  const H = ALTURA;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  if (cena.fundo === "foto" && foto) {
    cobrir(ctx, foto, 0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 0, W, H);
    return;
  }
  if (cena.fundo === "desfocado" && capa) {
    const lado = Math.max(W, H) * 1.4 * 1.1;
    const filtroOk = "filter" in ctx && ((ctx.filter = "blur(2px)"), ctx.filter === "blur(2px)");
    if (filtroOk) {
      ctx.filter = `blur(${10 * U}px) brightness(0.7) saturate(1.5)`;
      ctx.drawImage(capa, (W - lado) / 2, (H - lado) / 2, lado, lado);
      ctx.filter = "none";
    } else {
      // Sem `ctx.filter` (Safari antigo): reduzir e ampliar desfoca; o véu escurece.
      const p = document.createElement("canvas");
      p.width = p.height = 12;
      p.getContext("2d")!.drawImage(capa, 0, 0, 12, 12);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(p, (W - lado) / 2, (H - lado) / 2, lado, lado);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(0, 0, W, H);
    }
    return;
  }
  if (cena.fundo === "marca" || (cena.fundo === "foto" && !foto)) {
    ctx.fillStyle = C.marinho;
    ctx.fillRect(0, 0, W, H);
    const rx = 0.9 * W;
    const ry = 0.55 * H;
    ctx.save();
    ctx.translate(W / 2, H * 0.38);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, "rgba(232,154,60,0.22)");
    g.addColorStop(0.7, "rgba(232,154,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H * (rx / ry), W * 2, H * 2 * (rx / ry));
    ctx.restore();
    return;
  }
  const c = coresDoFundo(faixa ?? { id: "", title: "radioOn", artistName: "", hasCover: false }, cores);
  // Mesma linha do `linear-gradient(<ângulo>deg, …)` do CSS.
  const a = (c.angulo * Math.PI) / 180;
  const L = Math.abs((W / 2) * Math.sin(a)) + Math.abs((H / 2) * Math.cos(a));
  const dx = Math.sin(a) * L;
  const dy = -Math.cos(a) * L;
  const g = ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
  g.addColorStop(0, c.cor);
  g.addColorStop(0.78, c.cor2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/* ---------- Música (4 estilos) ---------- */

const ALT_TITULO = 5.4 * 1.25;
const ALT_ARTISTA = 3.8 * 1.5;

function nomes(ctx: Ctx, f: FaixaStory, fam: Fam, x: number, y: number, w: number, centro: boolean) {
  ctx.textBaseline = "middle";
  ctx.textAlign = centro ? "center" : "left";
  const px = centro ? x + w / 2 : x;
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${5.4 * U}px ${fam.sans}`;
  ctx.fillText(caber(ctx, f.title, w), px, y + (ALT_TITULO * U) / 2);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = `400 ${3.8 * U}px ${fam.sans}`;
  ctx.fillText(caber(ctx, f.artistName, w), px, y + (ALT_TITULO + ALT_ARTISTA / 2) * U);
}

function pintarMusica(ctx: Ctx, m: MusicaCena, f: FaixaStory, capa: HTMLImageElement, fam: Fam) {
  ctx.save();
  ctx.translate((m.x / 100) * LARGURA, (m.y / 100) * ALTURA);
  ctx.rotate((m.rot * Math.PI) / 180);
  ctx.scale(m.escala, m.escala);
  if (m.estilo === 0) {
    const w = 64 * U;
    const h = (64 + 3 + ALT_TITULO + ALT_ARTISTA) * U;
    const x = -w / 2;
    const y = -h / 2;
    ctx.save();
    sombra(ctx, 2, 6, "rgba(0,0,0,0.55)");
    retangulo(ctx, x, y, w, w, 3 * U);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();
    capaEm(ctx, capa, x, y, w, 3 * U);
    nomes(ctx, f, fam, x, y + w + 3 * U, w, false);
  } else if (m.estilo === 1) {
    const w = 62 * U;
    const h = (62 + 3.5 + ALT_TITULO + ALT_ARTISTA) * U;
    const cx = 0;
    const cy = -h / 2 + w / 2;
    const r = w / 2;
    ctx.save();
    sombra(ctx, 2, 6, "rgba(0,0,0,0.6)");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "#0b0e15";
    ctx.fill();
    ctx.restore();
    // Sulcos: anéis alternados de 0,45 cqw.
    ctx.fillStyle = "#1f2533";
    for (let k = 0.45 * U; k < r; k += 0.9 * U) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(r, k + 0.45 * U), 0, Math.PI * 2);
      ctx.arc(cx, cy, k, 0, Math.PI * 2, true);
      ctx.fill();
    }
    if ("createConicGradient" in ctx) {
      const g = ctx.createConicGradient(((30 - 90) * Math.PI) / 180, cx, cy);
      g.addColorStop(0, "rgba(255,255,255,0.1)");
      g.addColorStop(0.15, "rgba(255,255,255,0)");
      g.addColorStop(0.45, "rgba(255,255,255,0)");
      g.addColorStop(0.55, "rgba(232,154,60,0.14)");
      g.addColorStop(0.65, "rgba(232,154,60,0)");
      g.addColorStop(1, "rgba(255,255,255,0.1)");
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
    const ri = r * 0.38;
    ctx.beginPath();
    ctx.arc(cx, cy, ri + 0.6 * U, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, ri, 0, Math.PI * 2);
    ctx.clip();
    cobrir(ctx, capa, cx - ri, cy - ri, ri * 2, ri * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5 * U, 0, Math.PI * 2);
    ctx.fillStyle = C.marinho2;
    ctx.fill();
    nomes(ctx, f, fam, -w / 2, -h / 2 + w + 3.5 * U, w, true);
  } else if (m.estilo === 2) {
    const w = 80 * U;
    const h = (3 + 14 + 2.4 + 0.9 + 3) * U;
    const x = -w / 2;
    const y = -h / 2;
    retangulo(ctx, x, y, w, h, 5 * U);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const ix = x + 3 * U;
    const iy = y + 3 * U;
    capaEm(ctx, capa, ix, iy, 14 * U, 2 * U);
    const bx = x + w - 3 * U - 11 * U;
    ctx.beginPath();
    ctx.arc(bx + 5.5 * U, iy + 7 * U, 5.5 * U, 0, Math.PI * 2);
    ctx.fillStyle = C.ambar;
    ctx.fill();
    ctx.fillStyle = C.marinho;
    retangulo(ctx, bx + 3.8 * U, iy + 4.8 * U, 1.2 * U, 4.4 * U, 0.3 * U);
    ctx.fill();
    retangulo(ctx, bx + 6 * U, iy + 4.8 * U, 1.2 * U, 4.4 * U, 0.3 * U);
    ctx.fill();
    const nx = ix + 17 * U;
    nomes(ctx, f, fam, nx, iy + (14 - ALT_TITULO - ALT_ARTISTA) * 0.5 * U, bx - 3 * U - nx, false);
    const py = iy + (14 + 2.4) * U;
    retangulo(ctx, ix, py, w - 6 * U, 0.9 * U, 0.45 * U);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fill();
    retangulo(ctx, ix, py, (w - 6 * U) * 0.38, 0.9 * U, 0.45 * U);
    ctx.fillStyle = C.ambar;
    ctx.fill();
  } else {
    const w = 74 * U;
    const h = (4 + 17 + 3 + 7 + 4) * U;
    const x = -w / 2;
    const y = -h / 2;
    ctx.save();
    sombra(ctx, 1, 7, "rgba(0,0,0,0.6)");
    retangulo(ctx, x, y, w, h, 4 * U);
    ctx.fillStyle = "rgba(0,17,42,0.8)";
    ctx.fill();
    ctx.restore();
    const ix = x + 4 * U;
    const iy = y + 4 * U;
    capaEm(ctx, capa, ix, iy, 17 * U, 2.4 * U);
    // Play (triângulo) à direita.
    const px = x + w - 4 * U - 6 * U;
    ctx.beginPath();
    ctx.moveTo(px + 1.2 * U, iy + 8.5 * U - 2.6 * U);
    ctx.lineTo(px + 5.4 * U, iy + 8.5 * U);
    ctx.lineTo(px + 1.2 * U, iy + 8.5 * U + 2.6 * U);
    ctx.closePath();
    ctx.fillStyle = C.ambar;
    ctx.fill();
    const nx = ix + 20 * U;
    nomes(ctx, f, fam, nx, iy + (17 - ALT_TITULO - ALT_ARTISTA) * 0.5 * U, px - 3 * U - nx, false);
    const by = iy + 20 * U;
    const larg = w - 8 * U;
    const gap = 0.6 * U;
    const bw = (larg - gap * (BARRAS.length - 1)) / BARRAS.length;
    BARRAS.forEach((hb, i) => {
      const feito = i / BARRAS.length < 0.4;
      const alt = (hb / 100) * 7 * U;
      ctx.fillStyle = feito ? C.ambar : "rgba(255,255,255,0.55)";
      retangulo(ctx, ix + i * (bw + gap), by + (7 * U - alt) / 2, bw, alt, bw / 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

/* ---------- Texto ---------- */

const FONTE_CANVAS: Record<EstiloTexto, { peso: number; mono: boolean; caixaAlta: boolean; espaco: number; linha: number }> = {
  forte: { peso: 900, mono: false, caixaAlta: true, espaco: -0.03, linha: 0.92 },
  limpo: { peso: 600, mono: false, caixaAlta: false, espaco: -0.01, linha: 1.1 },
  mono: { peso: 500, mono: true, caixaAlta: true, espaco: 0.12, linha: 1.3 },
  fino: { peso: 200, mono: false, caixaAlta: false, espaco: -0.02, linha: 1 },
};

/** Quebra como a tela: parágrafos por "\n" e palavras até 84 cqw. */
function linhas(ctx: Ctx, texto: string, max: number): string[] {
  const out: string[] = [];
  for (const p of texto.split("\n")) {
    const palavras = p.split(/ +/).filter(Boolean);
    if (!palavras.length) {
      out.push("");
      continue;
    }
    let atual = palavras[0]!;
    for (const w of palavras.slice(1)) {
      const t = `${atual} ${w}`;
      if (ctx.measureText(t).width <= max) atual = t;
      else {
        out.push(atual);
        atual = w;
      }
    }
    out.push(atual);
  }
  return out;
}

function pintarTexto(ctx: Ctx, t: TextoCena, fam: Fam) {
  if (!t.t.trim()) return;
  const e = FONTE_CANVAS[t.estilo];
  const px = t.tam * U;
  ctx.save();
  ctx.font = `${e.peso} ${px}px ${e.mono ? fam.mono : fam.sans}`;
  espacamento(ctx, e.espaco, px);
  const texto = e.caixaAlta ? t.t.toLocaleUpperCase("pt-BR") : t.t;
  const ls = linhas(ctx, texto, 84 * U);
  const larguras = ls.map((l) => ctx.measureText(l).width);
  const largura = Math.max(...larguras);
  const passo = px * e.linha;
  const altura = passo * ls.length;
  const esq = t.alinhar === "esq";
  ctx.translate((t.x / 100) * LARGURA, (t.y / 100) * ALTURA);
  ctx.rotate(((t.rot ?? 0) * Math.PI) / 180);
  // Origem no canto esquerdo de cima do bloco (centrado em x, ou com a borda esquerda em x).
  ctx.translate(esq ? 0 : -largura / 2, -altura / 2);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const cor = t.cor ?? C.branco;
  ls.forEach((l, i) => {
    const lx = esq ? 0 : (largura - larguras[i]!) / 2;
    const ly = i * passo;
    if (t.destaque && l) {
      semSombra(ctx);
      ctx.fillStyle = "#fff";
      retangulo(ctx, lx - 1.4 * U, ly, larguras[i]! + 2.8 * U, passo, 1 * U);
      ctx.fill();
      ctx.fillStyle = cor !== C.branco ? cor : C.marinho;
    } else {
      sombra(ctx, 0.4, 1.2, "rgba(0,0,0,0.45)");
      ctx.fillStyle = cor;
    }
    ctx.fillText(l, lx, ly + passo / 2);
  });
  ctx.restore();
}

/* ---------- Figurinhas da marca ---------- */

function pilula(ctx: Ctx, w: number, h: number, raio: number, fundo: string) {
  retangulo(ctx, -w / 2, -h / 2, w, h, raio);
  ctx.fillStyle = fundo;
  ctx.fill();
}

function pintarFigurinhaMarca(ctx: Ctx, f: FigurinhaCena, faixa: FaixaStory | null, fam: Fam) {
  const s = f.tam ?? 1;
  ctx.save();
  ctx.translate((f.x / 100) * LARGURA, (f.y / 100) * ALTURA);
  ctx.rotate(((f.rot ?? 0) * Math.PI) / 180);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const fs = (v: number) => v * s * U;
  if (f.tipo === "ouca") {
    ctx.font = `700 ${fs(4)}px ${fam.sans}`;
    const a = ctx.measureText("Ouça na radio").width;
    const b = ctx.measureText("On").width + 2 * U;
    const w = fs(8) + a + 1.6 * U + b;
    const h = fs(4) * 1.5 + fs(4);
    ctx.save();
    sombra(ctx, 1, 3, "rgba(0,0,0,0.35)");
    pilula(ctx, w, h, h / 2, "#fff");
    ctx.restore();
    ctx.fillStyle = C.marinho;
    ctx.fillText("Ouça na radio", -w / 2 + fs(4), 0);
    const bx = -w / 2 + fs(4) + a + 1.6 * U;
    retangulo(ctx, bx, -fs(4) * 0.7, b, fs(4) * 1.4, U);
    ctx.fillStyle = C.ambar;
    ctx.fill();
    ctx.fillStyle = C.marinho;
    ctx.fillText("On", bx + U, 0);
  } else if (f.tipo === "selo") {
    ctx.save();
    sombra(ctx, 1, 3, "rgba(0,0,0,0.35)");
    ctx.beginPath();
    ctx.arc(0, 0, fs(8), 0, Math.PI * 2);
    ctx.fillStyle = C.ambar;
    ctx.fill();
    ctx.restore();
    ctx.font = `900 ${fs(6.5)}px ${fam.sans}`;
    ctx.textAlign = "center";
    ctx.fillStyle = C.marinho;
    ctx.fillText("On", 0, 0);
  } else if (f.tipo === "novo") {
    ctx.font = `500 ${fs(3.4)}px ${fam.mono}`;
    espacamento(ctx, 0.18, fs(3.4));
    const tw = ctx.measureText("NOVO SINGLE").width;
    const w = tw + fs(6);
    const h = fs(3.4) * 1.5 + fs(2.8);
    retangulo(ctx, -w / 2, -h / 2, w, h, 1.2 * U);
    ctx.strokeStyle = C.ambar;
    ctx.lineWidth = 0.5 * U;
    ctx.stroke();
    ctx.fillStyle = C.ambar;
    ctx.fillText("NOVO SINGLE", -w / 2 + fs(3), 0);
  } else if (f.tipo === "aoVivo") {
    ctx.font = `500 ${fs(3.4)}px ${fam.mono}`;
    espacamento(ctx, 0.16, fs(3.4));
    const tw = ctx.measureText("AO VIVO").width;
    const w = fs(6.8) + 2 * U + 1.6 * U + tw;
    const h = fs(3.4) * 1.5 + fs(3.2);
    pilula(ctx, w, h, h / 2, "rgba(0,17,42,0.85)");
    ctx.beginPath();
    ctx.arc(-w / 2 + fs(3.4) + U, 0, U, 0, Math.PI * 2);
    ctx.fillStyle = C.ambar;
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText("AO VIVO", -w / 2 + fs(3.4) + 3.6 * U, 0);
  } else if (f.tipo === "link") {
    ctx.font = `600 ${fs(3.8)}px ${fam.sans}`;
    const titulo = caber(ctx, (faixa?.title ?? "radioOn").toLocaleUpperCase("pt-BR"), 70 * U - fs(6.8) - 6 * U);
    const tw = ctx.measureText(titulo).width;
    const w = fs(6.8) + 4.4 * U + 1.6 * U + tw;
    const h = fs(3.8) * 1.5 + fs(4);
    ctx.save();
    sombra(ctx, 1, 3, "rgba(0,0,0,0.35)");
    pilula(ctx, w, h, 2 * U, "#fff");
    ctx.restore();
    // Ícone de elo: dois anéis inclinados.
    const ix = -w / 2 + fs(3.4) + 2.2 * U;
    ctx.save();
    ctx.translate(ix, 0);
    ctx.rotate(-Math.PI / 4);
    ctx.strokeStyle = C.ambar;
    ctx.lineWidth = 0.55 * U;
    retangulo(ctx, -2.4 * U, -0.9 * U, 2.8 * U, 1.8 * U, 0.9 * U);
    ctx.stroke();
    retangulo(ctx, -0.4 * U, -0.9 * U, 2.8 * U, 1.8 * U, 0.9 * U);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.ambar;
    ctx.fillText(titulo, -w / 2 + fs(3.4) + 6 * U, 0);
  }
  ctx.restore();
}

/* ---------- Montagem ---------- */

export type Recursos = { faixa: FaixaStory | null; capa: HTMLImageElement | null; cores: [string, string] | null; foto: HTMLImageElement | null };

/** Itens na ordem das camadas da tela (mesma regra do `Palco`). */
function emCamadas(cena: Cena) {
  const itens: { z: number; ordem: number; tipo: "musica" | "texto" | "fig" | "inter"; i: number }[] = [];
  cena.figurinhas.forEach((f, i) => itens.push({ z: f.z ?? 1, ordem: 0, tipo: "fig", i }));
  if (cena.interativo) itens.push({ z: 4, ordem: 1, tipo: "inter", i: 0 });
  if (cena.musica) itens.push({ z: cena.musica.z ?? 2, ordem: 2, tipo: "musica", i: 0 });
  cena.textos.forEach((t, i) => itens.push({ z: t.z ?? 3, ordem: 3, tipo: "texto", i }));
  return itens.sort((a, b) => a.z - b.z || a.ordem - b.ordem || a.i - b.i);
}

/**
 * Desenha a cena num canvas 1080 × 1920. `palco` é o elemento do palco na tela: os ícones em traço fino e a
 * enquete/contagem saem do SVG dele. `comInterativo`: só no PNG (no story publicado, o visualizador os desenha).
 */
export async function desenharCena(cena: Cena, r: Recursos, palco: HTMLElement | null, comInterativo: boolean): Promise<HTMLCanvasElement> {
  const fam = familias();
  await carregarFontes(fam);
  const svgDe = (alvo: string) => palco?.querySelector<SVGSVGElement>(`[data-alvo="${alvo}"] svg`) ?? null;
  const camadasSvg = new Map<string, CamadaSvg>();
  cena.figurinhas.forEach((f, i) => {
    const svg = ehElemento(f.tipo) ? svgDe(`f${i}`) : null;
    const lado = (f.tam ?? 14) * U;
    if (svg) camadasSvg.set(`f${i}`, { x: (f.x / 100) * LARGURA, y: (f.y / 100) * ALTURA, escala: 1, rotacao: ((f.rot ?? 0) * Math.PI) / 180, largura: lado, altura: lado, svg, cor: "#ffffff" });
  });
  const inter = cena.interativo;
  if (inter && comInterativo) {
    const svg = svgDe("inter");
    if (svg) camadasSvg.set("inter", { ...inter, ...caixaInterativo(inter.tipo), svg });
  }
  const css = camadasSvg.size ? await fontesEmbutidas() : "";
  const prontas = new Map(await Promise.all([...camadasSvg].map(async ([k, c]) => [k, await rasterizar(c, css).catch(() => null)] as const)));
  const logo = await imagem("/brand/logo.png").catch(() => null);

  const canvas = document.createElement("canvas");
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  pintarFundo(ctx, cena, r.faixa, r.capa, r.cores, r.foto);
  for (const it of emCamadas(cena)) {
    if (it.tipo === "musica" && cena.musica && r.faixa && r.capa) pintarMusica(ctx, cena.musica, r.faixa, r.capa, fam);
    else if (it.tipo === "texto") pintarTexto(ctx, cena.textos[it.i]!, fam);
    else if (it.tipo === "fig" || it.tipo === "inter") {
      const p = prontas.get(it.tipo === "inter" ? "inter" : `f${it.i}`);
      if (p) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotacao);
        ctx.scale(p.escala, p.escala);
        ctx.drawImage(p.imagem, -p.largura / 2, -p.altura / 2, p.largura, p.altura);
        ctx.restore();
      } else if (it.tipo === "fig") pintarFigurinhaMarca(ctx, cena.figurinhas[it.i]!, r.faixa, fam);
    }
  }
  if (logo) {
    const w = MARCA_DAGUA.largura * U;
    const h = (w * logo.naturalHeight) / Math.max(1, logo.naturalWidth);
    ctx.globalAlpha = MARCA_DAGUA.opacidade;
    ctx.drawImage(logo, MARCA_DAGUA.x * U, ALTURA - MARCA_DAGUA.base * U - h, w, h);
    ctx.globalAlpha = 1;
  }
  return canvas;
}

/** WebP abaixo do limite de stories (a qualidade cai só se precisar); sem WebP no navegador (Safari), JPEG. */
export async function paraPublicar(canvas: HTMLCanvasElement): Promise<File> {
  for (const tipo of ["image/webp", "image/jpeg"] as const) {
    for (const q of [0.9, 0.8, 0.65, 0.5, 0.35]) {
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, q));
      if (!blob || blob.type !== tipo) break;
      if (blob.size <= MAX_IMAGEM_BYTES) return new File([blob], tipo === "image/webp" ? "story.webp" : "story.jpg", { type: tipo });
    }
  }
  throw new Error("imagem");
}

export async function paraPng(canvas: HTMLCanvasElement, nome: string): Promise<File> {
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
  if (!blob) throw new Error("imagem");
  return new File([blob], nome, { type: "image/png" });
}
