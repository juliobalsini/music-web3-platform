// Biblioteca v2 (#321): regras puras de "Seus gêneros" e "Sugestões para você".

type Evento = { track_id: string; is_valid: boolean };
type FaixaGenero = { id: string; genre: string | null };

export type GeneroOuvido = { id: string; pct: number };

/**
 * Gêneros mais ouvidos nas escutas válidas, com % sobre as escutas que têm gênero (soma ≤ 100).
 * Vazio sem escuta válida com gênero. `maximo` limita a lista (3–5 na tela).
 */
export function seusGeneros(eventos: Evento[], faixas: FaixaGenero[], maximo = 5): GeneroOuvido[] {
  const porId = new Map(faixas.map((f) => [f.id, f.genre]));
  const cont = new Map<string, number>();
  let total = 0;
  for (const e of eventos) {
    if (!e.is_valid) continue;
    const g = porId.get(e.track_id);
    if (!g) continue;
    cont.set(g, (cont.get(g) ?? 0) + 1);
    total += 1;
  }
  if (total === 0) return [];
  return [...cont.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maximo)
    .map(([id, n]) => ({ id, pct: Math.max(1, Math.round((n / total) * 100)) }));
}

type FaixaSugestao = FaixaGenero & { artistId: string; likes: number; plays: number; createdAt: string };

/**
 * Faixas dos gêneros ouvidos que a pessoa ainda não ouviu (nem são dela), na ordem dos gêneros e,
 * dentro de cada gênero, as mais curtidas/ouvidas. Sem gênero ouvido, devolve vazio.
 */
export function sugestoesDosGeneros<T extends FaixaSugestao>(faixas: T[], generos: string[], ouvidas: Set<string>, userId: string | null, limite = 12): T[] {
  const ordem = new Map(generos.map((g, i) => [g, i]));
  const nota = (f: T) => f.likes * 10 + f.plays;
  return faixas
    .filter((f) => f.genre && ordem.has(f.genre) && !ouvidas.has(f.id) && f.artistId !== userId)
    .sort((a, b) => ordem.get(a.genre!)! - ordem.get(b.genre!)! || nota(b) - nota(a) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
    .slice(0, limite);
}
