// SVG da tela → imagem para o canvas (figurinhas em traço fino e enquete/contagem no PNG), com as fontes do app
// embutidas. Vindo do editor v2 (#387); usado pelo exportar do editor v3 (#443).
import type { Posicao } from "@/lib/stories/figurinhas";

export const TAMANHO_BASE = 72;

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
    ["200", "500", "600", "700", "800", "900"]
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
export function fontesEmbutidas(): Promise<string> {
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
export type CamadaSvg = Posicao & { svg: SVGSVGElement; largura: number; altura: number; /** `currentColor` dos ícones (a classe sai na cópia). */ cor?: string };
export type CamadaPronta = Posicao & { imagem: HTMLImageElement; largura: number; altura: number };

/** Serializa o SVG da tela (as mesmas marcações) com as fontes resolvidas e embutidas e o carrega como imagem. */
export async function rasterizar(c: CamadaSvg, css: string): Promise<CamadaPronta> {
  const f = familias();
  const copia = c.svg.cloneNode(true) as SVGSVGElement;
  copia.removeAttribute("style");
  copia.removeAttribute("class");
  if (c.cor) copia.setAttribute("color", c.cor);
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

