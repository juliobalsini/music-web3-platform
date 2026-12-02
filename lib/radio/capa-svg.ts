import { capaGerada } from "./rules.ts";

/** Composições de capa (escolhidas pelo hash do título). */
export const LAYOUTS = ["topo", "base", "vertical", "centro", "recorte"] as const;
export type LayoutCapa = (typeof LAYOUTS)[number];

type Paleta = { a: string; b: string; destaque: string };

const NEUTRA: Paleta = { a: "#18233F", b: "#0B1426", destaque: "#E89A3C" };
const FAMILIAS: { ids: string[]; p: Paleta }[] = [
  { ids: ["rock", "punk", "metal"], p: { a: "#4A1612", b: "#1C0A0A", destaque: "#F0A43C" } },
  { ids: ["samba", "pagode", "forro", "sertanejo", "mpb"], p: { a: "#7A3E10", b: "#2E1706", destaque: "#F6C46E" } },
  { ids: ["eletronica", "trap", "funk"], p: { a: "#3A1E78", b: "#120A2E", destaque: "#E89A3C" } },
  { ids: ["lo-fi", "bossa-nova", "folk", "instrumental"], p: { a: "#24493F", b: "#0D211C", destaque: "#EFB45A" } },
  { ids: ["jazz", "blues", "soul-rnb"], p: { a: "#12335F", b: "#07162B", destaque: "#E89A3C" } },
  { ids: ["hip-hop", "pop", "reggae", "gospel", "indie", "experimental"], p: { a: "#5B2447", b: "#220D1B", destaque: "#F2B760" } },
];
const CLIMAS: Record<string, Paleta> = {
  madrugada: { a: "#1B2A5C", b: "#080E24", destaque: "#E89A3C" },
  estrada: { a: "#6A4A14", b: "#241904", destaque: "#F6C46E" },
  foco: { a: "#2B3F3A", b: "#0F1A18", destaque: "#EFB45A" },
  chuva: { a: "#1C4A58", b: "#09212A", destaque: "#EFB45A" },
  pista: { a: "#5C1E5E", b: "#1E0A20", destaque: "#F2B760" },
  domingo: { a: "#6B3A2A", b: "#26130C", destaque: "#F6C46E" },
};

/** Paleta por gênero principal, depois por clima, depois neutra. Texto sempre claro sobre fundo escuro (AA). */
export function paletaCapa(genero?: string | null, clima?: string | null): Paleta {
  return FAMILIAS.find((f) => genero && f.ids.includes(genero))?.p ?? (clima ? CLIMAS[clima] : undefined) ?? NEUTRA;
}

const TEXTO = "#F6EBD9";

function h(texto: string): number {
  let x = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    x ^= texto.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

export function layoutCapa(titulo: string): LayoutCapa {
  return LAYOUTS[(h(`${titulo.trim().toLowerCase()}·l`) >>> 3) % LAYOUTS.length];
}

export function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Quebra em linhas de até `max` caracteres (palavras longas são cortadas); no máx. `linhas`, com reticências. */
export function quebrar(texto: string, max: number, linhas: number): string[] {
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let atual = "";
  for (let p of palavras) {
    while (p.length > max) {
      if (atual) { out.push(atual); atual = ""; }
      out.push(p.slice(0, max));
      p = p.slice(max);
    }
    if (!atual) atual = p;
    else if (atual.length + 1 + p.length <= max) atual += ` ${p}`;
    else { out.push(atual); atual = p; }
  }
  if (atual) out.push(atual);
  if (out.length > linhas) {
    const cortado = out.slice(0, linhas);
    cortado[linhas - 1] = `${cortado[linhas - 1].slice(0, Math.max(1, max - 1))}…`;
    return cortado;
  }
  return out;
}

type Opcoes = { artista?: string | null; genero?: string | null; clima?: string | null; mini?: boolean };

/** Tamanho de fonte (viewBox 100) que cabe `max` caracteres em `largura` e `linhas` linhas. */
function fonte(titulo: string, largura: number, linhas: number, teto: number, piso: number): { size: number; lns: string[] } {
  for (let s = teto; s >= piso; s -= 1) {
    const max = Math.floor(largura / (s * 0.58));
    const lns = quebrar(titulo, max, linhas + 1);
    if (lns.length <= linhas && lns.every((l) => !l.endsWith("…"))) return { size: s, lns };
  }
  const max = Math.floor(largura / (piso * 0.58));
  return { size: piso, lns: quebrar(titulo, max, linhas) };
}

function fundo(titulo: string, p: Paleta, uid: string, layout: LayoutCapa, a: number, ang: number, mini: boolean): string {
  const x = 20 + (a % 60);
  // Formas amplas e faixas derivadas do hash; granulação sutil por feTurbulence (determinística).
  const formas =
    layout === "vertical"
      ? `<rect x="${x}" width="${30 + (a % 20)}" height="100" fill="${p.destaque}" fill-opacity="0.16"/>`
      : `<circle cx="${a % 2 ? 105 : -5}" cy="${20 + (a % 60)}" r="${48 + (a % 18)}" fill="${p.destaque}" fill-opacity="0.18"/><rect y="${(a >>> 4) % 2 ? 0 : 78}" width="100" height="22" fill="${p.destaque}" fill-opacity="0.1"/>`;
  return (
    `<defs><linearGradient id="g${uid}" gradientTransform="rotate(${ang} .5 .5)"><stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/></linearGradient>` +
    `${mini ? "" : `<filter id="n${uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="${a % 50}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>`}</defs>` +
    `<rect width="100" height="100" fill="url(#g${uid})"/>${formas}${mini ? "" : `<rect width="100" height="100" filter="url(#n${uid})" opacity="0.08"/>`}`
  );
}

/**
 * Conteúdo SVG (viewBox 100x100) da capa gerada v2: fundo geométrico por gênero e tipografia do título/artista.
 * Todo texto do usuário é escapado como nó de texto SVG; o resto são números e cores fixos.
 */
export function capaSvgInterno(titulo: string, uid = "c", o: Opcoes = {}): string {
  const c = capaGerada(titulo);
  const p = paletaCapa(o.genero, o.clima);
  const a = h(titulo.trim().toLowerCase());
  const layout = layoutCapa(titulo);
  const base = fundo(titulo, p, uid, layout, a, c.angulo, !!o.mini);
  const fam = `font-family="system-ui,sans-serif" fill="${TEXTO}"`;
  if (o.mini) {
    return `${base}<text x="50" y="68" text-anchor="middle" font-size="58" font-weight="800" ${fam}>${escapar(c.letra)}</text><rect x="38" y="78" width="24" height="5" rx="2.5" fill="${p.destaque}"/>`;
  }
  const artista = (o.artista ?? "").trim();
  const art = artista ? quebrar(artista, 22, 1)[0] : "";
  const barra = (x: number, y: number, w = 14) => `<rect x="${x}" y="${y}" width="${w}" height="3" fill="${p.destaque}"/>`;
  const artEl = (x: number, y: number, anchor = "start") =>
    art ? `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="6.5" font-weight="600" letter-spacing=".4" ${fam} fill-opacity=".85">${escapar(art.toUpperCase())}</text>` : "";
  const linhasEl = (lns: string[], x: number, y0: number, size: number, anchor = "start") =>
    lns.map((l, i) => `<text x="${x}" y="${y0 + i * size * 1.08}" text-anchor="${anchor}" font-size="${size}" font-weight="800" ${fam}>${escapar(l)}</text>`).join("");
  let corpo = "";
  if (layout === "topo") {
    const f = fonte(titulo, 80, 3, 17, 8);
    corpo = barra(10, 10) + linhasEl(f.lns, 10, 28, f.size) + artEl(10, 91);
  } else if (layout === "base") {
    const f = fonte(titulo, 80, 3, 17, 8);
    const y0 = 90 - (art ? 12 : 4) - (f.lns.length - 1) * f.size * 1.08;
    corpo = barra(10, y0 - f.size - 5) + linhasEl(f.lns, 10, y0, f.size) + artEl(10, 91);
  } else if (layout === "vertical") {
    const f = fonte(titulo, 80, 2, 15, 8);
    corpo = `<g transform="translate(24 90) rotate(-90)">${linhasEl(f.lns, 0, 0, f.size)}${art ? artEl(0, f.size * 1.08 * f.lns.length + 4) : ""}</g>${barra(78, 10, 12)}`;
  } else if (layout === "centro") {
    const f = fonte(titulo, 74, 3, 16, 8);
    const alto = (f.lns.length - 1) * f.size * 1.08;
    corpo = linhasEl(f.lns, 50, 50 - alto / 2 + f.size * 0.3, f.size, "middle") + barra(43, 50 + alto / 2 + 10, 14) + artEl(50, 92, "middle");
  } else {
    const f = fonte(titulo, 80, 2, 12, 7);
    corpo = `<text x="-6" y="82" font-size="120" font-weight="900" ${fam} fill-opacity=".12">${escapar(c.letra)}</text>` + linhasEl(f.lns, 10, 70, f.size) + artEl(10, 91) + barra(10, 12);
  }
  return base + corpo;
}

/** Capa gerada como data URI (para imagens geradas no servidor, como o Open Graph). */
export function capaSvgDataUri(titulo: string, o: Opcoes = {}): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600">${capaSvgInterno(titulo, "c", o)}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Capa gerada como URI de imagem (usável no navegador): o texto fica isolado da árvore de acessibilidade. */
export function capaSvgUri(titulo: string, o: Opcoes = {}): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${capaSvgInterno(titulo, "c", o)}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
