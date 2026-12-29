import { capaGerada, type Glifo } from "./rules.ts";

const L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const FORMAS: Record<Glifo, string> = {
  nota: `<ellipse cx="-7" cy="17" rx="10" ry="7" transform="rotate(-20 -7 17)" stroke="none"/><path d="M2.5 15 V-26 C4 -12 22 -12 17 6" ${L} stroke-width="4.5"/>`,
  colcheias: `<ellipse cx="-17" cy="19" rx="9" ry="6.5" transform="rotate(-20 -17 19)" stroke="none"/><ellipse cx="9" cy="13" rx="9" ry="6.5" transform="rotate(-20 9 13)" stroke="none"/><path d="M-9 17 V-18 M17 11 V-25" ${L} stroke-width="4"/><path d="M-11 -17 L19 -27 V-17 L-11 -7 Z" stroke="none"/>`,
  equalizador: [-28, -14, 0, 14, 28].map((cx, i) => { const h = [22, 42, 54, 34, 46][i]; return `<rect x="${cx - 4}" y="${-h / 2}" width="8" height="${h}" rx="4" stroke="none"/>`; }).join(""),
  vinil: '<circle r="27" stroke="none"/><circle r="21" fill="none" stroke="black" stroke-opacity="0.3" stroke-width="1.2"/><circle r="16" fill="none" stroke="black" stroke-opacity="0.3" stroke-width="1.2"/><circle r="9" fill="black" fill-opacity="0.45" stroke="none"/><circle r="2" fill="white" stroke="none"/><path d="M-17 -12 A21 21 0 0 1 -6 -20" fill="none" stroke="black" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>',
  fone: `<path d="M-22 6 V-2 A22 22 0 0 1 22 -2 V6" ${L} stroke-width="5"/><rect x="-29" y="2" width="13" height="24" rx="5.5" stroke="none"/><rect x="16" y="2" width="13" height="24" rx="5.5" stroke="none"/>`,
  microfone: `<rect x="-9" y="-30" width="18" height="34" rx="9" stroke="none"/><path d="M-17 -4 V1 A17 17 0 0 0 17 1 V-4 M0 18 V28 M-12 28 H12" ${L} stroke-width="4.5"/>`,
  onda: [-32, -24, -16, -8, 0, 8, 16, 24, 32].map((x, i) => { const h = [8, 20, 34, 46, 56, 40, 28, 16, 8][i]; return `<path d="M${x} ${-h / 2} V${h / 2}" ${L} stroke-width="4.5"/>`; }).join(""),
  clave: `<g transform="scale(1.3)"><path d="M3 -31 C-8 -22 -10 -9 -2 2 C6 12 12 5 8 -2 C3 -10 -10 -4 -10 8 C-10 20 3 24 8 17 M3 -31 C8 -26 8 -18 2 -8 L-1 24 C-2 31 -12 32 -11 25" ${L} stroke-width="3.6"/></g>`,
};

/** Ícones de leitura horizontal ficam sem rotação; os demais giram no máximo ±20°. */
const GIRA: ReadonlySet<Glifo> = new Set<Glifo>(["nota", "colcheias", "vinil"]);

const TEXTURAS = {
  linhas: (id: string, t = "") => `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"${t && ` patternTransform="${t}"`}><rect width="6" height="1.4" fill="white"/></pattern>`,
  pontos: (id: string, t = "") => `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse"${t && ` patternTransform="${t}"`}><circle cx="2" cy="2" r="1.1" fill="white"/></pattern>`,
  diagonais: (id: string, t = "") => `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="${t && `${t} `}rotate(45)"><rect width="2" height="7" fill="white"/></pattern>`,
  ondas: (id: string, t = "") => `<pattern id="${id}" width="16" height="8" patternUnits="userSpaceOnUse"${t && ` patternTransform="${t}"`}><path d="M0 4 q4 -4 8 0 t8 0" fill="none" stroke="white" stroke-width="1"/></pattern>`,
} as const;

/** Camadas da capa: `tudo` (padrão), só o `fundo` (gradiente e textura miúda) ou só o `glifo` (anéis e ícone, fundo transparente). */
export type PartesCapa = "tudo" | "fundo" | "glifo";

/**
 * Conteúdo SVG (viewBox 100x100) da capa gerada: gradiente do par de cores, textura, anéis e glifo.
 * Só usa números e cores derivados do título (nenhum texto do usuário entra no markup).
 * Fundos de ponta a ponta (Vibes, #497) usam `fundo` cobrindo o card e `glifo` num quadrado contido, para o ícone
 * não estourar a tela; no `fundo` a textura é reduzida porque o SVG é ampliado ao cobrir.
 */
export function capaSvgInterno(titulo: string, uid = "c", partes: PartesCapa = "tudo"): string {
  const c = capaGerada(titulo);
  const aneis = Array.from({ length: c.aneis }, (_, i) => `<circle cx="50" cy="50" r="${40 + c.aneis - i * 9}" fill="none" stroke="white" stroke-opacity="0.16" stroke-width="1.2"/>`).join("");
  const glifo = `<g transform="translate(50 50) rotate(${GIRA.has(c.glifo) ? (c.rotacao % 41) - 20 : 0})" fill="white" stroke="white" fill-opacity="0.9" stroke-opacity="0.9">${FORMAS[c.glifo]}</g>`;
  if (partes === "glifo") return aneis + glifo;
  const fundo =
    `<defs><linearGradient id="g${uid}" gradientTransform="rotate(${c.angulo} .5 .5)"><stop offset="0" stop-color="${c.cor}"/><stop offset="1" stop-color="${c.cor2}"/></linearGradient>${TEXTURAS[c.textura](`t${uid}`, partes === "fundo" ? "scale(0.25)" : "")}</defs>` +
    `<rect width="100" height="100" fill="url(#g${uid})"/><rect width="100" height="100" fill="url(#t${uid})" opacity="0.13"/>`;
  return partes === "fundo" ? fundo : fundo + aneis + glifo;
}
