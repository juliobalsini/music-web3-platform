// KPIs da semana (#322): cálculo puro para os anéis de "Sua semana" (ouvinte) e "Últimos 7 dias" (artista).
import type { ResumoArtista } from "@/lib/tracks/rules";

export type Kpi = {
  rotulo: string;
  /** Texto do centro do anel (número grande). */
  valor: string;
  /** Preenchimento do anel, de 0 a 1. */
  fracao: number;
  /** Variação em % contra a semana anterior (null quando não há base). */
  variacao: number | null;
  /** Texto completo para leitores de tela. */
  aria: string;
};

const DIA = 86_400_000;
const SEMANA = 7 * DIA;
const pt = (n: number) => n.toLocaleString("pt-BR");

/** Variação % arredondada; null sem base (anterior ≤ 0). */
export function variacaoPct(atual: number, anterior: number): number | null {
  if (!(anterior > 0)) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

/** Fração segura de 0 a 1. */
export const fracao = (parte: number, todo: number) => (todo > 0 && Number.isFinite(parte) ? Math.min(1, Math.max(0, parte / todo)) : 0);

type Evento = { track_id: string; started_at: string; seconds_listened: number; is_valid: boolean };
type FaixaInfo = { id: string; artistId: string; genre: string | null };

/** Os 4 KPIs do ouvinte: minutos (vs semana anterior), faixas ouvidas, gênero principal (%) e artistas diferentes. */
export function kpisOuvinte(eventos: Evento[], faixas: FaixaInfo[], agora: number, rotuloGenero: (id: string) => string = (id) => id): Kpi[] {
  const porId = new Map(faixas.map((f) => [f.id, f]));
  let seg = 0;
  let segAnt = 0;
  let escutas = 0;
  const tracks = new Set<string>();
  const artistas = new Set<string>();
  const generos = new Map<string, number>();
  for (const e of eventos) {
    if (!e.is_valid) continue;
    const idade = agora - Date.parse(e.started_at);
    if (!Number.isFinite(idade) || idade < 0) continue;
    if (idade < SEMANA) {
      seg += Math.max(0, e.seconds_listened);
      const f = porId.get(e.track_id);
      escutas += 1;
      tracks.add(e.track_id);
      if (f) {
        artistas.add(f.artistId);
        if (f.genre) generos.set(f.genre, (generos.get(f.genre) ?? 0) + 1);
      }
    } else if (idade < 2 * SEMANA) segAnt += Math.max(0, e.seconds_listened);
  }
  const min = Math.floor(seg / 60);
  const minAnt = Math.floor(segAnt / 60);
  const [topo, nTopo] = [...generos.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [null, 0];
  const totalGen = [...generos.values()].reduce((s, n) => s + n, 0);
  const pctGenero = Math.round(fracao(nTopo, totalGen) * 100);
  return [
    { rotulo: "Minutos", valor: pt(min), fracao: fracao(min, Math.max(min, minAnt)), variacao: variacaoPct(min, minAnt), aria: `${pt(min)} minutos ouvidos na semana` },
    { rotulo: "Faixas", valor: pt(tracks.size), fracao: fracao(tracks.size, escutas), variacao: null, aria: `${pt(tracks.size)} faixas diferentes ouvidas` },
    { rotulo: topo ? rotuloGenero(topo) : "Gênero", valor: topo ? `${pctGenero}%` : "–", fracao: topo ? pctGenero / 100 : 0, variacao: null, aria: topo ? `Gênero principal: ${rotuloGenero(topo)}, ${pctGenero}% das escutas` : "Sem gênero principal ainda" },
    { rotulo: "Artistas", valor: pt(artistas.size), fracao: fracao(artistas.size, escutas), variacao: null, aria: `${pt(artistas.size)} artistas diferentes ouvidos` },
  ];
}

/** Os 4 KPIs do artista: reproduções (vs semana anterior), ouvintes na semana, dias com escuta e faixa top (% das reproduções). */
export function kpisArtista(r: ResumoArtista): Kpi[] {
  const diasComEscuta = r.dias.filter((d) => d.valor > 0).length;
  const pctTop = r.maisTocada ? Math.round(fracao(r.maisTocada.reproducoes, r.reproducoes) * 100) : 0;
  return [
    { rotulo: "Reproduções", valor: pt(r.semana), fracao: fracao(r.semana, Math.max(r.semana, r.semanaAnterior)), variacao: variacaoPct(r.semana, r.semanaAnterior), aria: `${pt(r.semana)} reproduções na semana` },
    { rotulo: "Ouvintes", valor: pt(r.ouvintesSemana), fracao: fracao(r.ouvintesSemana, r.semana), variacao: null, aria: `${pt(r.ouvintesSemana)} ouvintes diferentes na semana` },
    { rotulo: "Dias ativos", valor: `${diasComEscuta}/7`, fracao: diasComEscuta / 7, variacao: null, aria: `${diasComEscuta} de 7 dias com reproduções` },
    { rotulo: "Faixa top", valor: r.maisTocada ? `${pctTop}%` : "–", fracao: pctTop / 100, variacao: null, aria: r.maisTocada ? `Faixa mais tocada: ${r.maisTocada.title}, ${pctTop}% das reproduções` : "Sem faixa mais tocada ainda" },
  ];
}

/** Índice do dia de maior valor (primeiro em empate); -1 se todos forem 0. */
export function indiceDoMaior(valores: { valor: number }[]): number {
  let melhor = -1;
  let max = 0;
  valores.forEach((v, i) => { if (v.valor > max) { max = v.valor; melhor = i; } });
  return melhor;
}
