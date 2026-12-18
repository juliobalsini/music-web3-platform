// Painéis do dono v2 (#406, fatia 2): só estatística (números, gráficos, fotos e capas com valor). Regras puras;
// linha sem dado some (nada de painel cheio de zeros); abas só dos papéis conquistados.

import { variacaoPct } from "../radio/kpis.ts";
import { ABAS_PERFIL, type AbaPerfil } from "./abas.ts";

const DIA = 86_400_000;

export type EscutaDono = { track_id: string; seconds_listened: number; is_valid: boolean; started_at: string };

/** Abas do próprio painel: Ouvinte sempre (é a base); Artista e Playlister só conquistados. */
export function abasDoDono(p: { artista: boolean; playlister: boolean }): AbaPerfil[] {
  return ABAS_PERFIL.filter((a) => a === "ouvinte" || (a === "artista" ? p.artista : p.playlister));
}

const naJanela = (e: EscutaDono, agora: number, de: number, ate: number) => {
  const t = Date.parse(e.started_at);
  return Number.isFinite(t) && t > agora - de && t <= agora - ate;
};

/** Minutos ouvidos na semana (todas as escutas, como "Minutos por dia"), variação e faixas diferentes. */
export function semanaDoOuvinte(escutas: readonly EscutaDono[], agora: number, dias = 7): { minutos: number; variacao: number | null; faixas: number } {
  const SEMANA = dias * DIA;
  const seg = (de: number, ate: number) => escutas.filter((e) => naJanela(e, agora, de, ate)).reduce((n, e) => n + Math.max(0, e.seconds_listened), 0);
  const atual = seg(SEMANA, 0);
  const minutos = Math.round(atual / 60);
  const faixas = new Set(escutas.filter((e) => naJanela(e, agora, SEMANA, 0)).map((e) => e.track_id)).size;
  return { minutos, variacao: minutos > 0 ? variacaoPct(atual, seg(2 * SEMANA, SEMANA)) : null, faixas };
}

/** "12h40", "45 min" ou "1h". */
export function textoHoras(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Faixas da semana: escutas válidas por faixa nos últimos 7 dias, da mais ouvida (só as do catálogo). */
export function faixasDaSemana(escutas: readonly EscutaDono[], noCatalogo: ReadonlySet<string>, agora: number, max = 8, dias = 7): { id: string; vezes: number }[] {
  const n = new Map<string, number>();
  for (const e of escutas) if (e.is_valid && noCatalogo.has(e.track_id) && naJanela(e, agora, dias * DIA, 0)) n.set(e.track_id, (n.get(e.track_id) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([id, vezes]) => ({ id, vezes }));
}

/** Parte de cada item no total, em % inteiro (o maior resto completa 100). */
export function porcentagens<T extends { valor: number }>(itens: readonly T[]): (T & { pct: number })[] {
  const total = itens.reduce((n, i) => n + i.valor, 0);
  if (total <= 0) return [];
  const brutos = itens.map((i) => (i.valor / total) * 100);
  const pct = brutos.map(Math.floor);
  let falta = 100 - pct.reduce((a, b) => a + b, 0);
  const ordem = brutos.map((b, i) => [b - Math.floor(b), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of ordem) {
    if (falta <= 0) break;
    pct[i]++;
    falta--;
  }
  return itens.map((i, k) => ({ ...i, pct: pct[k] }));
}

/** Playlist em alta: a de mais escutas (sem escuta nenhuma, nada). */
export function playlistEmAlta<T extends { escutas: number }>(lista: readonly T[]): T | null {
  return lista.reduce<T | null>((m, p) => (p.escutas > 0 && (!m || p.escutas > m.escutas) ? p : m), null);
}

/** Número curto em pt-BR: 1.904, 12,4 mil. */
export function numeroCurto(n: number): string {
  if (n < 10_000) return n.toLocaleString("pt-BR");
  return `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
}
