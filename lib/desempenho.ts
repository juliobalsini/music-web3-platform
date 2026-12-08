// Gráficos de desempenho (#322): cálculo puro dos KPIs em anéis, igual para ouvinte e artista.

export type Kpi = {
  rotulo: string;
  /** Texto grande no centro do anel. */
  valor: string;
  /** Preenchimento do anel, de 0 a 1. */
  fracao: number;
  /** Variação vs semana anterior em %, ou null sem base. */
  variacao: number | null;
  /** Complemento do aria-label (ex.: "de 12 reproduções"). */
  apoio?: string;
};

const limitar = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** Variação percentual inteira (null quando a semana anterior é zero). */
export function variacaoPct(atual: number, anterior: number): number | null {
  if (!(anterior > 0)) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

/** Anel de contagem: preenche pela razão com o maior entre a semana e a anterior (sem base, cheio se houver valor). */
export function fracaoContagem(atual: number, anterior: number): number {
  const base = Math.max(atual, anterior);
  return base > 0 ? limitar(atual / base) : 0;
}

/** Texto de variação: "▲ 12%", "▼ 5%", "= 0%" ou "" sem base. */
export function textoVariacao(v: number | null): string {
  if (v === null) return "";
  if (v === 0) return "= 0%";
  return `${v > 0 ? "▲" : "▼"} ${Math.abs(v)}%`;
}

/** aria-label do KPI com todos os números. */
export function rotuloAcessivel(k: Kpi): string {
  const v = k.variacao === null ? "" : k.variacao === 0 ? ", igual à semana anterior" : `, ${k.variacao > 0 ? "alta" : "queda"} de ${Math.abs(k.variacao)}% em relação à semana anterior`;
  return `${k.rotulo}: ${k.valor}${k.apoio ? ` ${k.apoio}` : ""}${v}`;
}

/** Índice do maior dia (o primeiro em empate); -1 se todos forem zero. */
export function indiceDoMaiorDia(valores: number[]): number {
  let melhor = -1;
  let max = 0;
  valores.forEach((v, i) => {
    if (Number.isFinite(v) && v > max) {
      max = v;
      melhor = i;
    }
  });
  return melhor;
}

type Escuta = { track_id: string; started_at: string; seconds_listened: number; is_valid: boolean };
type FaixaInfo = { id: string; artistId: string; genre: string | null };
const DIA = 86_400_000;

/** KPIs do ouvinte: minutos, faixas ouvidas, gênero principal (%) e artistas diferentes; semana atual vs anterior. */
export function kpisOuvinte(escutas: Escuta[], faixas: FaixaInfo[], agora: number, rotuloGenero: (id: string) => string): Kpi[] {
  const porId = new Map(faixas.map((f) => [f.id, f]));
  const hoje = Math.floor(agora / DIA);
  const sem = [
    { seg: 0, faixas: new Set<string>(), artistas: new Set<string>(), generos: new Map<string, number>(), n: 0 },
    { seg: 0, faixas: new Set<string>(), artistas: new Set<string>(), generos: new Map<string, number>(), n: 0 },
  ];
  for (const e of escutas) {
    const t = Date.parse(e.started_at);
    if (!Number.isFinite(t)) continue;
    const atras = hoje - Math.floor(t / DIA);
    const s = atras >= 0 && atras < 7 ? sem[0] : atras >= 7 && atras < 14 ? sem[1] : null;
    if (!s) continue;
    s.seg += Math.max(0, e.seconds_listened);
    if (!e.is_valid) continue;
    const f = porId.get(e.track_id);
    if (!f) continue;
    s.n += 1;
    s.faixas.add(f.id);
    s.artistas.add(f.artistId);
    if (f.genre) s.generos.set(f.genre, (s.generos.get(f.genre) ?? 0) + 1);
  }
  const [a, p] = sem;
  const minA = Math.floor(a.seg / 60);
  const minP = Math.floor(p.seg / 60);
  const topo = [...a.generos.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0];
  const totalGen = [...a.generos.values()].reduce((s, n) => s + n, 0);
  const pct = topo && totalGen > 0 ? Math.round((topo[1] / totalGen) * 100) : 0;
  return [
    { rotulo: "Minutos", valor: String(minA), fracao: fracaoContagem(minA, minP), variacao: variacaoPct(minA, minP), apoio: "minutos na semana" },
    { rotulo: "Faixas ouvidas", valor: String(a.faixas.size), fracao: fracaoContagem(a.faixas.size, p.faixas.size), variacao: variacaoPct(a.faixas.size, p.faixas.size) },
    { rotulo: topo ? rotuloGenero(topo[0]) : "Gênero principal", valor: `${pct}%`, fracao: limitar(pct / 100), variacao: null, apoio: "das escutas" },
    { rotulo: "Artistas", valor: String(a.artistas.size), fracao: fracaoContagem(a.artistas.size, p.artistas.size), variacao: variacaoPct(a.artistas.size, p.artistas.size), apoio: "artistas diferentes" },
  ];
}

/** KPIs do artista: reproduções, ouvintes únicos, em playlists e faixa top (% das reproduções). */
export function kpisArtista(r: { semana: number; semanaAnterior: number; ouvintes: number; reproducoes: number; maisTocada: { title: string; reproducoes: number } | null }, emPlaylists: number): Kpi[] {
  const pctTop = r.maisTocada && r.reproducoes > 0 ? Math.round((r.maisTocada.reproducoes / r.reproducoes) * 100) : 0;
  return [
    { rotulo: "Reproduções", valor: String(r.semana), fracao: fracaoContagem(r.semana, r.semanaAnterior), variacao: variacaoPct(r.semana, r.semanaAnterior), apoio: "nos últimos 7 dias" },
    { rotulo: "Ouvintes", valor: String(r.ouvintes), fracao: r.ouvintes > 0 ? 1 : 0, variacao: null, apoio: "únicos no total" },
    { rotulo: "Em playlists", valor: String(emPlaylists), fracao: emPlaylists > 0 ? 1 : 0, variacao: null, apoio: "playlists públicas" },
    { rotulo: r.maisTocada ? `Top: ${r.maisTocada.title}` : "Faixa top", valor: `${pctTop}%`, fracao: limitar(pctTop / 100), variacao: null, apoio: "das reproduções" },
  ];
}
