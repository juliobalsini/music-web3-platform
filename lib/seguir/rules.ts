/** Regras puras de "seguir" (sem servidor): quem pode seguir quem. */
export function podeSeguir(eu: string | null, alvo: string, plataforma: string | readonly string[]): boolean {
  const oficiais = typeof plataforma === "string" ? [plataforma] : plataforma;
  return !oficiais.includes(alvo) && eu !== alvo;
}

export type Seguido = { id: string; nome: string; desde: string };

type PerfilSeguido = { display_name: string | null; deleted_at?: string | null };

/** Linhas do Supabase (follows + profiles) → lista ordenada do mais recente, sem nomes vazios nem contas excluídas. */
export function paraSeguidos(linhas: { followed_id: string; created_at: string; profiles: PerfilSeguido | PerfilSeguido[] | null }[]): Seguido[] {
  return linhas
    .map((l) => ({ l, p: Array.isArray(l.profiles) ? l.profiles[0] : l.profiles }))
    .filter(({ p }) => !p?.deleted_at)
    .map(({ l, p }) => ({ id: l.followed_id, nome: p?.display_name?.trim() || "Perfil", desde: l.created_at }))
    .sort((a, b) => b.desde.localeCompare(a.desde));
}

/** Conexão do menu lateral (#404): foto de quem você segue e de quem te segue; `sugestao` = "Para conhecer" (#433). */
export type Conexao = { id: string; nome: string; foto: string | null; seguindo: boolean; sugestao?: true };
type Vinculo = { id: string; desde: string };

/**
 * Carrossel do menu (#404): quem você segue primeiro (mais recente antes), depois quem te segue e você ainda não
 * segue; sem repetição, sem você mesmo e sem perfis excluídos (ausentes de `perfis`). Até `limite` itens.
 */
export function montarConexoes(
  eu: string,
  seguindo: Vinculo[],
  seguidores: Vinculo[],
  perfis: Map<string, { nome: string; foto: string | null }>,
  limite = 20,
): { itens: Conexao[]; total: number } {
  const recentes = (l: Vinculo[]) => [...l].sort((a, b) => b.desde.localeCompare(a.desde));
  const vistos = new Set<string>([eu]);
  const todos: Conexao[] = [];
  for (const [lista, segue] of [[recentes(seguindo), true], [recentes(seguidores), false]] as const) {
    for (const v of lista) {
      const p = perfis.get(v.id);
      if (!p || vistos.has(v.id)) continue;
      vistos.add(v.id);
      todos.push({ id: v.id, nome: p.nome, foto: p.foto, seguindo: segue });
    }
  }
  return { itens: todos.slice(0, limite), total: todos.length };
}

/** Abaixo disso o carrossel do menu completa com sugestões "Para conhecer" (#433); com ele cheio, elas somem. */
export const MINIMO_CONEXOES = 6;
/** Tamanho da linha quando entra sugestão (conexões + sugestões). */
export const LINHA_CONEXOES = 10;

/**
 * Candidatos a "Para conhecer" (#433), em rodízio entre as fontes (artistas que a pessoa ouviu e não segue, artistas
 * em alta, playlisters com as playlists mais ouvidas): a 1ª de cada fonte, depois a 2ª… Sem repetir e sem `excluir`
 * (a própria pessoa e quem já está no carrossel). Devolve até `limite` ids, na ordem.
 */
export function misturarSugestoes(fontes: readonly (readonly string[])[], excluir: ReadonlySet<string>, limite: number): string[] {
  const vistos = new Set(excluir);
  const r: string[] = [];
  const maior = Math.max(0, ...fontes.map((f) => f.length));
  for (let i = 0; i < maior && r.length < limite; i++) {
    for (const f of fontes) {
      const id = f[i];
      if (id === undefined || vistos.has(id)) continue;
      vistos.add(id);
      r.push(id);
      if (r.length >= limite) break;
    }
  }
  return r;
}

/**
 * Completa o carrossel com sugestões (#433): conexões primeiro, sugestões no fim, só enquanto houver menos de
 * `MINIMO_CONEXOES` conexões; a linha fica com até `LINHA_CONEXOES` itens. Só entram ids presentes em `perfis` (perfis
 * reais, não excluídos) e em `publicos` (privacidade). `total` continua sendo o de conexões.
 */
export function completarComSugestoes(
  conexoes: { itens: Conexao[]; total: number },
  candidatos: readonly string[],
  perfis: Map<string, { nome: string; foto: string | null }>,
  publicos: ReadonlySet<string>,
): { itens: Conexao[]; total: number } {
  if (conexoes.itens.length >= MINIMO_CONEXOES) return conexoes;
  const ja = new Set(conexoes.itens.map((c) => c.id));
  const extras: Conexao[] = [];
  for (const id of candidatos) {
    if (conexoes.itens.length + extras.length >= LINHA_CONEXOES) break;
    const p = perfis.get(id);
    if (!p || ja.has(id) || !publicos.has(id)) continue;
    ja.add(id);
    extras.push({ id, nome: p.nome, foto: p.foto, seguindo: false, sugestao: true });
  }
  return { itens: [...conexoes.itens, ...extras], total: conexoes.total };
}
