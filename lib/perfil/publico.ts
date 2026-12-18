// Perfil público v2 (#405, fatia 2): linhas por papel com dados reais. Regras puras (as consultas ficam em
// publico-queries.ts). Linha sem dado some; aba sem linha some; com um papel só, sem barra de abas.

import { reconhecerLink, MAX_LINKS, type LinkPerfil } from "./links.ts";
import { REDES, type Sobre } from "./sobre.ts";

/** Janela do lado de ouvinte e dos fãs: o que a pessoa ouviu nos últimos 90 dias. */
export const DIAS_PUBLICO = 90;
export const MAX_LINHA = 10;
export const MAX_TOP = 5;

export type PessoaLinha = { id: string; nome: string; foto: string | null; /** Valor sob o nome (painel do dono: "34%"). */ apoio?: string };

/** Ids na ordem de quem mais aparece (empate: quem apareceu primeiro), sem os excluídos. */
export function rankear(ids: readonly (string | null | undefined)[], excluir: ReadonlySet<string> = new Set(), max = MAX_LINHA): string[] {
  const n = new Map<string, number>();
  for (const id of ids) if (id && !excluir.has(id)) n.set(id, (n.get(id) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([id]) => id);
}

/** Artistas preferidos: os donos das faixas mais ouvidas (sem a própria pessoa nem faixas fora do catálogo). */
export function artistasPreferidos(trackIds: readonly string[], artistaDe: ReadonlyMap<string, string>, eu: string, max = MAX_LINHA): string[] {
  return rankear(trackIds.map((t) => artistaDe.get(t)), new Set([eu]), max);
}

/** Mais tocadas: as faixas com mais escutas válidas (só do catálogo publicado). */
export function maisTocadas(trackIds: readonly string[], noCatalogo: ReadonlySet<string>, max = MAX_TOP): string[] {
  return rankear(trackIds.filter((t) => noCatalogo.has(t)), new Set(), max);
}

/**
 * Fila do Tocar do perfil (#428): artista = as próprias faixas (já na ordem do "Ouça primeiro"); só playlister = a
 * playlist em alta (mais escutas; empate ou zero: a primeira da vitrine); só ouvinte = as mais ouvidas dele (vazia se o
 * lado de ouvinte está desligado, e o botão some). Faixa fora do catálogo publicado não entra.
 */
export function filaDoTocar<T extends { id: string }>(p: {
  artista: readonly T[];
  playlists: readonly { escutas: number; faixas: readonly string[] }[];
  ouvidas: readonly T[];
  porId: ReadonlyMap<string, T>;
}): T[] {
  if (p.artista.length > 0) return [...p.artista];
  const comFaixas = p.playlists.filter((pl) => pl.faixas.some((t) => p.porId.has(t)));
  if (comFaixas.length > 0) {
    const alta = comFaixas.reduce((m, pl) => (pl.escutas > m.escutas ? pl : m), comFaixas[0]!);
    return [...new Set(alta.faixas)].flatMap((t) => { const f = p.porId.get(t); return f ? [f] : []; });
  }
  return [...p.ouvidas];
}

/** Prova social do playlister (#428): "N escutas geradas" (soma das escutas das faixas das playlists públicas); zero some. */
export function textoEscutasGeradas(n: number): string | null {
  if (n <= 0) return null;
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? "escuta gerada" : "escutas geradas"}`;
}

/** Artistas que o playlister curte: os que mais aparecem nas playlists públicas dele (sem ele mesmo). */
export function artistasDasPlaylists(faixasPorPlaylist: readonly (readonly string[])[], artistaDe: ReadonlyMap<string, string>, eu: string, max = MAX_LINHA): string[] {
  return rankear(faixasPorPlaylist.flat().map((t) => artistaDe.get(t)), new Set([eu]), max);
}

/** Links das redes salvos no Sobre (#274) → ícones do perfil v2, na ordem das redes, até 6. Inválido some. */
export function linksDoSobre(sobre: Pick<Sobre, "links">): LinkPerfil[] {
  const r: LinkPerfil[] = [];
  for (const { chave } of REDES) {
    const url = sobre.links[chave];
    const l = url ? reconhecerLink(url) : null;
    if (l && r.length < MAX_LINKS) r.push(l);
  }
  return r;
}
