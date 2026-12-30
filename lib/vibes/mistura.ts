// Vibes v2 (#506): regras puras da mistura do feed da plataforma (sem servidor; testáveis).
// Ninguém "cria vibe": o feed mistura o que é publicado, priorizando o novo e o pouco ouvido.

import type { FaixaListada } from "../radio/rules.ts";

export type TipoVibe = "musica" | "story" | "artista" | "playlist";

/** Proporção alvo de cada tipo no feed (soma 1). */
export const PESOS: Record<TipoVibe, number> = { musica: 0.5, story: 0.2, artista: 0.15, playlist: 0.15 };
/** No máximo este nº de cards do mesmo tipo seguidos. */
export const MAX_SEGUIDOS = 2;
export const TOTAL_VIBES = 20;
/** Segmentos (stories) por card de story. */
export const MAX_SEGMENTOS = 5;

export type SegmentoStory = { id: string; body: string | null; hasImage: boolean; createdAt: string; faixa: FaixaListada | null; inicio: number };

export type ItemVibe =
  | { tipo: "musica"; chave: string; etiqueta: "Novidade" | "Pra você"; faixa: FaixaListada }
  | { tipo: "story"; chave: string; autorId: string; autorNome: string; foto: string | null; plataforma: boolean; segmentos: SegmentoStory[] }
  | { tipo: "artista"; chave: string; artistaId: string; nome: string; cidade: string | null; bio: string | null; foto: string | null; capa: string | null; faixa: FaixaListada }
  | { tipo: "playlist"; chave: string; playlistId: string; titulo: string; curador: string | null; total: number; mosaico: { id: string; title: string; hasCover: boolean }[]; capa: string | null; faixa: FaixaListada; fila: FaixaListada[] };

/**
 * Intercala as listas (cada uma já na ordem de prioridade) seguindo `PESOS`: a cada posição entra o tipo mais atrasado
 * em relação à sua cota, sem passar de `MAX_SEGUIDOS` iguais seguidos. Tipo sem itens sai da conta (os outros completam).
 * Se só restar um tipo, ele segue mesmo repetido: o feed nunca fica vazio enquanto houver conteúdo.
 */
export function misturar<T extends { tipo: TipoVibe }>(listas: Partial<Record<TipoVibe, T[]>>, total = TOTAL_VIBES): T[] {
  const tipos = Object.keys(PESOS) as TipoVibe[];
  const pos: Record<TipoVibe, number> = { musica: 0, story: 0, artista: 0, playlist: 0 };
  const resto = (t: TipoVibe) => (listas[t]?.length ?? 0) - pos[t];
  const saida: T[] = [];
  while (saida.length < total) {
    const vivos = tipos.filter((t) => resto(t) > 0);
    if (vivos.length === 0) break;
    const soma = vivos.reduce((s, t) => s + PESOS[t], 0);
    const ultimos = saida.slice(-MAX_SEGUIDOS).map((i) => i.tipo);
    const cheio = ultimos.length === MAX_SEGUIDOS && ultimos.every((t) => t === ultimos[0]) ? ultimos[0] : null;
    const candidatos = vivos.filter((t) => t !== cheio);
    const pool = candidatos.length > 0 ? candidatos : vivos;
    const n = saida.length + 1;
    // Atraso = quanto falta para a cota proporcional (entre os tipos que ainda têm itens); empate: ordem de `PESOS`.
    let melhor = pool[0];
    let atraso = -Infinity;
    for (const t of pool) {
      const usados = saida.filter((i) => i.tipo === t).length;
      const a = (PESOS[t] / soma) * n - usados;
      if (a > atraso + 1e-9) {
        melhor = t;
        atraso = a;
      }
    }
    saida.push(listas[melhor]![pos[melhor]++]);
  }
  return saida;
}

/** Músicas: novidades primeiro ("Novidade"), depois pouco ouvidas e o resto ("Pra você"), sem repetir faixa. */
export function ordenarMusicas(novidades: FaixaListada[], descobertas: FaixaListada[], resto: FaixaListada[]): { faixa: FaixaListada; etiqueta: "Novidade" | "Pra você" }[] {
  const vistos = new Set<string>();
  const r: { faixa: FaixaListada; etiqueta: "Novidade" | "Pra você" }[] = [];
  for (const [lista, etiqueta] of [[novidades, "Novidade"], [descobertas, "Pra você"], [resto, "Pra você"]] as const) {
    for (const f of lista) if (!vistos.has(f.id) && vistos.add(f.id)) r.push({ faixa: f, etiqueta });
  }
  return r;
}

/**
 * Artistas para conhecer: os menos ouvidos primeiro (soma das escutas das faixas), depois quem publicou mais recente.
 * Quem o ouvinte já segue fica para o fim. Cada um vem com a faixa mais ouvida (empate: a mais nova).
 */
export function artistasParaConhecer(faixas: FaixaListada[], seguidos: ReadonlySet<string>): { artistaId: string; nome: string; faixa: FaixaListada }[] {
  const por = new Map<string, { nome: string; plays: number; recente: string; faixa: FaixaListada }>();
  for (const f of faixas) {
    const a = por.get(f.artistId);
    if (!a) {
      por.set(f.artistId, { nome: f.artistName, plays: f.plays, recente: f.createdAt, faixa: f });
      continue;
    }
    a.plays += f.plays;
    if (f.createdAt > a.recente) a.recente = f.createdAt;
    if (f.plays > a.faixa.plays || (f.plays === a.faixa.plays && f.createdAt > a.faixa.createdAt)) a.faixa = f;
  }
  return [...por.entries()]
    .sort(([ia, a], [ib, b]) => Number(seguidos.has(ia)) - Number(seguidos.has(ib)) || a.plays - b.plays || b.recente.localeCompare(a.recente))
    .map(([artistaId, a]) => ({ artistaId, nome: a.nome, faixa: a.faixa }));
}
