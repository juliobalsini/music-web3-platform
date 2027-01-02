// Dados do "cartão player" sem o desenho: as telas de consumo montam os dados sem levar o gerador de SVG
// (`cartao.ts`) para o JS inicial (DECISIONS 216).
export type CartaoDados =
  | { tipo: "faixa"; titulo: string; artista: string; capa?: string }
  | { tipo: "playlist"; titulo: string; curador: string; faixas: number; capas?: string[] }
  | { tipo: "album"; titulo: string; artista: string; ano?: number | null; capa?: string }
  | { tipo: "perfil"; nome: string; papel: "Artista" | "Playlister"; generos?: string[]; foto?: string }
  | { tipo: "marca" };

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
