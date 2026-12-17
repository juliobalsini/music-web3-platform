// Origem de cada escuta (#427): de onde veio o play. Gravada pelo servidor em `listen_events.origem` (só rótulo de
// estatística: não entra na validação da escuta nem nos pontos). Regras puras, sem DOM.

export const ORIGENS = ["radio", "playlist", "link_compartilhado", "story", "busca", "perfil", "outro"] as const;
export type Origem = (typeof ORIGENS)[number];
export type OrigemEscuta = { origem: Origem; ref: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ROTULO_ORIGEM: Record<Origem, string> = {
  radio: "Rádio",
  playlist: "Playlists",
  link_compartilhado: "Link",
  story: "Stories",
  busca: "Busca",
  perfil: "Perfil",
  outro: "Outros",
};

/** Valida o que o cliente mandou: origem fora da lista vira "outro"; ref só uuid e só para playlist/perfil/story. */
export function normalizarOrigem(origem: unknown, ref: unknown): OrigemEscuta {
  const o = (ORIGENS as readonly unknown[]).includes(origem) ? (origem as Origem) : "outro";
  const comRef = o === "playlist" || o === "perfil" || o === "story";
  return { origem: o, ref: comRef && typeof ref === "string" && UUID.test(ref) ? ref.toLowerCase() : null };
}

/**
 * Origem pela tela em que o play começou. `chegouPorLink` = a sessão abriu nesta página vindo de fora (link
 * compartilhado); `/?tocar=` é o link do Player On.
 */
export function origemDaTela(pathname: string, search: string, chegouPorLink: boolean): OrigemEscuta {
  const q = new URLSearchParams(search);
  if (chegouPorLink || q.has("tocar")) return { origem: "link_compartilhado", ref: null };
  const [, raiz, id] = pathname.split("/");
  const ref = id && UUID.test(id) ? id.toLowerCase() : null;
  if (!raiz) return { origem: "radio", ref: null };
  if (raiz === "playlist") return { origem: "playlist", ref };
  if (raiz === "perfil") return { origem: "perfil", ref };
  if (raiz === "story" || raiz === "stories") return { origem: "story", ref };
  if (raiz === "explorar" && q.get("q")) return { origem: "busca", ref: null };
  return { origem: "outro", ref: null };
}

/**
 * Barra de origem: soma por origem (segundos ouvidos ou ouvintes), as 3 maiores e o resto em "Outros".
 * Sem origem registrada (escutas antigas), nada.
 */
export function fatiasDeOrigem(itens: readonly { origem: string | null; valor: number }[]): { rotulo: string; valor: number }[] {
  const soma = new Map<Origem, number>();
  for (const i of itens) {
    if (!i.origem || i.valor <= 0) continue;
    const o = normalizarOrigem(i.origem, null).origem;
    soma.set(o, (soma.get(o) ?? 0) + i.valor);
  }
  const ordem = [...soma.entries()].filter(([o]) => o !== "outro").sort((a, b) => b[1] - a[1]);
  const resto = ordem.slice(3).reduce((n, [, v]) => n + v, 0) + (soma.get("outro") ?? 0);
  const fatias = ordem.slice(0, 3).map(([o, valor]) => ({ rotulo: ROTULO_ORIGEM[o], valor }));
  return resto > 0 ? [...fatias, { rotulo: ROTULO_ORIGEM.outro, valor: resto }] : fatias;
}

/** Ouvintes distintos por origem (a primeira origem de cada pessoa no período conta). */
export function ouvintesPorOrigem(escutas: readonly { user_id: string; origem: string | null; started_at: string }[]): { origem: string; valor: number }[] {
  const primeira = new Map<string, { origem: string; t: string }>();
  for (const e of escutas) {
    if (!e.origem) continue;
    const atual = primeira.get(e.user_id);
    if (!atual || e.started_at < atual.t) primeira.set(e.user_id, { origem: e.origem, t: e.started_at });
  }
  const n = new Map<string, number>();
  for (const { origem } of primeira.values()) n.set(origem, (n.get(origem) ?? 0) + 1);
  return [...n.entries()].map(([origem, valor]) => ({ origem, valor }));
}

/**
 * "Faixas que seguram o ouvinte": fração média ouvida (segundos medidos no servidor ÷ duração, até 1) por faixa,
 * só com `minimo` escutas ou mais; da maior para a menor.
 */
export function faixasQueSeguram(
  escutas: readonly { track_id: string; seconds_listened: number }[],
  duracao: ReadonlyMap<string, number>,
  minimo = 3,
  max = 8,
): { id: string; pct: number }[] {
  const soma = new Map<string, { f: number; n: number }>();
  for (const e of escutas) {
    const d = duracao.get(e.track_id);
    if (!d || d <= 0) continue;
    const s = soma.get(e.track_id) ?? { f: 0, n: 0 };
    s.f += Math.min(1, Math.max(0, e.seconds_listened) / d);
    s.n++;
    soma.set(e.track_id, s);
  }
  return [...soma.entries()]
    .filter(([, s]) => s.n >= minimo)
    .map(([id, s]) => ({ id, pct: Math.round((s.f / s.n) * 100) }))
    .filter((x) => x.pct > 0)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, max);
}
