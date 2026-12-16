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

/** Conexão do menu lateral (#404): foto de quem você segue e de quem te segue. */
export type Conexao = { id: string; nome: string; foto: string | null; seguindo: boolean };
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
