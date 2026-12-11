// Modelo único do "cartão player" (1200x630) das prévias de compartilhamento (#341).
// Função pura: devolve o SVG; quem rasteriza (sharp no Actions ou canvas no navegador) fica de fora.
export type CartaoDados =
  | { tipo: "faixa"; titulo: string; artista: string; capa?: string }
  | { tipo: "playlist"; titulo: string; curador: string; faixas: number; capas?: string[] }
  | { tipo: "album"; titulo: string; artista: string; ano?: number | null; capa?: string }
  | { tipo: "perfil"; nome: string; papel: "Artista" | "Playlister"; generos?: string[]; foto?: string }
  | { tipo: "marca" };

export const CARTAO = { largura: 1200, altura: 630, kbMax: 300 } as const;
export const LEMA = "Música independente para os melhores ouvintes";

/** Escapa texto para dentro do SVG. */
export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Quebra em até `max` linhas de `colunas` caracteres; o excedente vira reticências. */
export function quebrar(texto: string, colunas: number, max: number): string[] {
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  let atual = "";
  let i = 0;
  for (; i < palavras.length; i++) {
    const p = palavras[i];
    const prox = atual ? `${atual} ${p}` : p;
    if (prox.length <= colunas) { atual = prox; continue; }
    if (atual) linhas.push(atual);
    if (linhas.length === max) { atual = ""; break; }
    atual = p;
  }
  if (atual && linhas.length < max) { linhas.push(atual); i = palavras.length; }
  const cortou = i < palavras.length || linhas.some((l) => l.length > colunas);
  const saida = linhas.slice(0, max).map((l) => (l.length > colunas ? `${l.slice(0, colunas - 1)}…` : l));
  if (cortou && saida.length) {
    const u = saida.length - 1;
    saida[u] = saida[u].endsWith("…") ? saida[u] : `${saida[u].slice(0, Math.max(0, colunas - 1)).trimEnd()}…`;
  }
  return saida;
}

const FUNDO = "#00112A";
const AMBAR = "#E89A3C";
const FONTE = "font-family=\"Lato, 'DejaVu Sans', sans-serif\"";

function texto(linhas: string[], x: number, y: number, tam: number, peso: number, cor: string): string {
  return linhas.map((l, i) => `<text x="${x}" y="${y + i * Math.round(tam * 1.2)}" ${FONTE} font-size="${tam}" font-weight="${peso}" fill="${cor}">${esc(l)}</text>`).join("");
}

function imagem(href: string | undefined, x: number, y: number, w: number, h: number, raio: number, id: string): string {
  const base = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${raio}" fill="#0E2A52"/>`;
  if (!href) return base;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${raio}"/></clipPath>${base}<image href="${esc(href)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
}

function mosaico(capas: string[] | undefined, x: number, y: number, lado: number, raio: number): string {
  if (!capas || capas.length === 0) return imagem(undefined, x, y, lado, lado, raio, "m0");
  if (capas.length < 4) return imagem(capas[0], x, y, lado, lado, raio, "m0");
  const m = lado / 2;
  return `<clipPath id="mm"><rect x="${x}" y="${y}" width="${lado}" height="${lado}" rx="${raio}"/></clipPath><g clip-path="url(#mm)">${capas.slice(0, 4).map((c, i) => imagem(c, x + (i % 2) * m, y + Math.floor(i / 2) * m, m, m, 0, `m${i + 1}`)).join("")}</g>`;
}

const logo = `<g transform="translate(1040 566)"><circle cx="0" cy="0" r="14" fill="${AMBAR}"/><text x="24" y="7" ${FONTE} font-size="22" font-weight="700" fill="#fff">radioOn</text></g>`;
const play = (x: number, y: number) => `<g><circle cx="${x + 36}" cy="${y + 36}" r="36" fill="${AMBAR}"/><path d="M${x + 28} ${y + 20}L${x + 54} ${y + 36}L${x + 28} ${y + 52}Z" fill="${FUNDO}"/></g>`;

/** Monta o SVG do cartão por tipo. Títulos: 2 linhas; demais textos: 1 linha, sempre cortados com reticências. */
export function cartaoSvg(d: CartaoDados): string {
  const abre = `<svg xmlns="http://www.w3.org/2000/svg" width="${CARTAO.largura}" height="${CARTAO.altura}" viewBox="0 0 ${CARTAO.largura} ${CARTAO.altura}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2A57"/><stop offset="1" stop-color="${FUNDO}"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/>`;
  let corpo = "";
  if (d.tipo === "marca") {
    corpo = `<circle cx="600" cy="230" r="70" fill="${AMBAR}"/><path d="M575 190L640 230L575 270Z" fill="${FUNDO}"/>` +
      `<text x="600" y="380" text-anchor="middle" ${FONTE} font-size="84" font-weight="700" fill="#fff">radio<tspan fill="${AMBAR}">On</tspan></text>` +
      `<text x="600" y="450" text-anchor="middle" ${FONTE} font-size="32" fill="#C9D4E6">${esc(LEMA)}</text>`;
    return `${abre}${corpo}</svg>`;
  }
  const L = 420;
  if (d.tipo === "faixa") {
    corpo = imagem(d.capa, 90, 105, L, L, 32, "c") + texto(quebrar(d.titulo, 22, 2), 560, 230, 58, 700, "#fff") +
      texto(quebrar(d.artista, 34, 1), 560, 352, 34, 400, "#C9D4E6") + play(560, 400) + texto(["Ouça na radioOn"], 650, 450, 30, 700, AMBAR);
  } else if (d.tipo === "playlist") {
    corpo = mosaico(d.capas, 90, 105, L, 32) + texto(quebrar(d.titulo, 22, 2), 560, 230, 58, 700, "#fff") +
      texto(quebrar(`Playlist de ${d.curador} · ${d.faixas} ${d.faixas === 1 ? "faixa" : "faixas"}`, 38, 1), 560, 352, 32, 400, "#C9D4E6") + play(560, 400) + texto(["Ouça na radioOn"], 650, 450, 30, 700, AMBAR);
  } else if (d.tipo === "album") {
    const sub = d.ano ? `${d.artista} · ${d.ano}` : d.artista;
    corpo = imagem(d.capa, 90, 105, L, L, 32, "c") + texto(quebrar(d.titulo, 22, 2), 560, 230, 58, 700, "#fff") +
      texto(quebrar(sub, 36, 1), 560, 352, 32, 400, "#C9D4E6") + play(560, 400) + texto(["Ouça na radioOn"], 650, 450, 30, 700, AMBAR);
  } else {
    const generos = (d.generos ?? []).slice(0, 3).join(" · ");
    corpo = `<clipPath id="f"><circle cx="300" cy="315" r="210"/></clipPath><circle cx="300" cy="315" r="210" fill="#0E2A52"/>` +
      (d.foto
        ? `<image href="${esc(d.foto)}" x="90" y="105" width="420" height="420" preserveAspectRatio="xMidYMid slice" clip-path="url(#f)"/>`
        : `<text x="300" y="375" text-anchor="middle" ${FONTE} font-size="170" font-weight="700" fill="${AMBAR}">${esc(Array.from(d.nome.trim())[0]?.toUpperCase() ?? "")}</text>`) +
      texto(quebrar(d.nome, 22, 2), 560, 250, 58, 700, "#fff") + texto([d.papel], 560, 340, 34, 700, AMBAR) +
      (generos ? texto(quebrar(generos, 38, 1), 560, 395, 30, 400, "#C9D4E6") : "") + texto(["Ouça na radioOn"], 560, 480, 30, 700, "#fff");
  }
  return `${abre}${corpo}${logo}</svg>`;
}

type FaixaDoCartao = { id: string; title: string; artistName: string; hasCover: boolean };

/** Dados do cartão de uma faixa para desenhar no navegador (capa pela rota do app, que redireciona ao proxy). */
export function cartaoDaFaixa(f: FaixaDoCartao): CartaoDados {
  return { tipo: "faixa", titulo: f.title, artista: f.artistName, capa: f.hasCover ? `/api/tracks/${f.id}/capa` : undefined };
}

/** Dados do cartão de uma playlist: capa própria ou as capas das 4 primeiras faixas (mosaico). */
export function cartaoDaPlaylist(p: { titulo: string; curador: string | null; faixas: FaixaDoCartao[]; capa?: string | null }): CartaoDados {
  const capas = p.capa ? [p.capa] : p.faixas.filter((f) => f.hasCover).slice(0, 4).map((f) => `/api/tracks/${f.id}/capa`);
  return { tipo: "playlist", titulo: p.titulo, curador: p.curador ?? "radioOn", faixas: p.faixas.length, capas };
}
