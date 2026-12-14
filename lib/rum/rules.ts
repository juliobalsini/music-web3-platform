// RUM próprio (#354, fatia 5): regras puras da amostra (cliente e servidor) e do resumo do painel.
// Sem dado pessoal: só rota normalizada, país/borda (do servidor) e tempos em ms.

export type Metricas = { ttfb: number | null; fcp: number | null; lcp: number | null; som: number | null };
export type Amostra = Metricas & { rota: string };
export type LinhaRum = { rota: string; pais: string | null; ttfb_ms: number | null; fcp_ms: number | null; lcp_ms: number | null; som_ms: number | null };

/** Fração de visitas medidas (o resto não envia nada). */
export const AMOSTRAGEM = 0.5;
/** Teto de tempo aceito (ms); acima disso a medida é descartada (aba em segundo plano, suspensão). */
export const MS_MAX = 60_000;
/** Limite por IP e por instância do Worker (melhor esforço, sem armazenamento). */
export const RUM_POR_MINUTO = 10;
/** Janela do painel. */
export const DIAS_RUM = 30;
/** Grupos de país do painel; o resto cai em "outros". */
export const PAISES_RUM = ["BR", "US", "PT"] as const;

const ROTAS_ID: [RegExp, string][] = [
  [/^\/faixa\/[^/]+$/, "/faixa/[id]"],
  [/^\/playlist\/[^/]+$/, "/playlist/[id]"],
  [/^\/album\/[^/]+$/, "/album/[id]"],
  [/^\/perfil\/[^/]+$/, "/perfil/[id]"],
  [/^\/story\/[^/]+$/, "/story/[id]"],
];
const ROTAS_FIXAS = new Set(["/", "/explorar", "/biblioteca", "/minha-radio", "/buscar"]);

/** Caminho → rota sem ids (nunca guarda o id do item). Desconhecida → "/outras". */
export function normalizarRota(caminho: string): string {
  const p = caminho.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (ROTAS_FIXAS.has(p)) return p;
  for (const [re, rota] of ROTAS_ID) if (re.test(p)) return rota;
  return "/outras";
}

const ROTAS_VALIDAS = new Set([...ROTAS_FIXAS, ...ROTAS_ID.map(([, r]) => r), "/outras"]);

function ms(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > MS_MAX) return null;
  return Math.round(v);
}

/** Valida o corpo do beacon. null: inválido ou sem nenhuma métrica. */
export function lerAmostra(corpo: unknown): Amostra | null {
  if (!corpo || typeof corpo !== "object") return null;
  const b = corpo as Record<string, unknown>;
  if (typeof b.rota !== "string" || !ROTAS_VALIDAS.has(b.rota)) return null;
  const m = { ttfb: ms(b.ttfb), fcp: ms(b.fcp), lcp: ms(b.lcp), som: ms(b.som) };
  if (m.ttfb === null && m.fcp === null && m.lcp === null && m.som === null) return null;
  return { rota: b.rota, ...m };
}

/** País (cf-ipcountry) em 2 letras maiúsculas; XX/T1 (desconhecido/Tor) e lixo → null. */
export function lerPais(v: string | null | undefined): string | null {
  const p = v?.trim().toUpperCase();
  return p && /^[A-Z]{2}$/.test(p) && p !== "XX" && p !== "T1" ? p : null;
}

/** Borda da Cloudflare (colo, código IATA). */
export function lerColo(v: unknown): string | null {
  return typeof v === "string" && /^[A-Z]{3,4}$/.test(v) ? v : null;
}

export function grupoPais(pais: string | null): string {
  return pais && (PAISES_RUM as readonly string[]).includes(pais) ? pais : "outros";
}

/** Percentil por posição mais próxima (p em 0–100). Lista vazia → null. */
export function percentil(valores: number[], p: number): number | null {
  const v = valores.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (v.length === 0) return null;
  const i = Math.min(v.length - 1, Math.max(0, Math.ceil((p / 100) * v.length) - 1));
  return v[i];
}

export type LinhaResumo = { grupo: string; n: number; ttfb: [number | null, number | null]; som: [number | null, number | null]; lcp: [number | null, number | null] };

function resumir(grupo: string, linhas: LinhaRum[]): LinhaResumo {
  const col = (k: "ttfb_ms" | "som_ms" | "lcp_ms") => linhas.map((l) => l[k]).filter((x): x is number => x !== null);
  const par = (k: "ttfb_ms" | "som_ms" | "lcp_ms"): [number | null, number | null] => [percentil(col(k), 50), percentil(col(k), 75)];
  return { grupo, n: linhas.length, ttfb: par("ttfb_ms"), som: par("som_ms"), lcp: par("lcp_ms") };
}

/** Mediana e p75 por grupo de país (ordem fixa) e por rota (mais amostras primeiro). */
export function resumoRum(linhas: LinhaRum[]): { porPais: LinhaResumo[]; porRota: LinhaResumo[] } {
  const agrupar = (chave: (l: LinhaRum) => string) => {
    const m = new Map<string, LinhaRum[]>();
    for (const l of linhas) m.set(chave(l), [...(m.get(chave(l)) ?? []), l]);
    return m;
  };
  const pais = agrupar((l) => grupoPais(l.pais));
  const rota = agrupar((l) => l.rota);
  return {
    porPais: [...PAISES_RUM, "outros"].filter((g) => pais.has(g)).map((g) => resumir(g, pais.get(g)!)),
    porRota: [...rota.entries()].sort((a, b) => b[1].length - a[1].length).map(([g, ls]) => resumir(g, ls)),
  };
}

/** "mediana / p75" em segundos com 2 casas, para o painel. */
export function textoPar([m, p]: [number | null, number | null]): string {
  const s = (v: number | null) => (v === null ? "–" : `${(v / 1000).toFixed(2)} s`);
  return m === null ? "sem dados" : `${s(m)} / ${s(p)}`;
}

/** Pausa que o ouvinte não pediu (#385): só estados e motivo, para achar a causa da rádio que para com a tela apagada. */
export type Pausa = { motivo: (typeof MOTIVOS_PAUSA)[number]; ctx: (typeof ESTADOS_CTX)[number]; vis: "visible" | "hidden" };
export const MOTIVOS_PAUSA = ["meio", "sem-url", "play-recusado"] as const;
export const ESTADOS_CTX = ["running", "suspended", "interrupted", "closed", "sem-grafo"] as const;

/** Valida o beacon de pausa. null: não é pausa ou campo fora da lista. */
export function lerPausa(corpo: unknown): Pausa | null {
  if (!corpo || typeof corpo !== "object") return null;
  const b = corpo as Record<string, unknown>;
  if (b.tipo !== "pausa") return null;
  const motivo = MOTIVOS_PAUSA.find((m) => m === b.motivo);
  const ctx = ESTADOS_CTX.find((c) => c === b.ctx);
  const vis = b.vis === "visible" || b.vis === "hidden" ? b.vis : null;
  return motivo && ctx && vis ? { motivo, ctx, vis } : null;
}
