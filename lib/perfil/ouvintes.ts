/** Janela de "ouvintes do mês" no perfil público (#274): últimos 28 dias, como os serviços de streaming. */
export const DIAS_OUVINTES = 28;

/** Pessoas diferentes com escuta válida na janela (só a contagem sai do servidor; quem ouviu fica privado). */
export function ouvintesNoPeriodo(linhas: { user_id: string; started_at: string }[], agora: number, dias = DIAS_OUVINTES): number {
  const desde = agora - dias * 24 * 60 * 60 * 1000;
  const pessoas = new Set<string>();
  for (const l of linhas) {
    const t = Date.parse(l.started_at);
    if (Number.isFinite(t) && t >= desde && t <= agora) pessoas.add(l.user_id);
  }
  return pessoas.size;
}

/** "1 ouvinte no mês" / "1.234 ouvintes no mês". */
export function textoOuvintes(n: number): string {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? "ouvinte" : "ouvintes"} no mês`;
}
