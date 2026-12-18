/** Estação contínua (#455): o Player On nunca para; o que vem depois da fila do contexto sai daqui. */
type Item = { id: string; artistId: string; genre: string | null; mood: string | null };

/** Mínimo de faixas "a seguir" que o player mantém na fila antes de pedir mais à estação. */
export const MIN_A_SEGUIR = 3;
/** Quantas faixas a estação devolve por pedido. */
export const LOTE_ESTACAO = 8;

/**
 * Continuação a partir da faixa `de`: primeiro as outras do mesmo artista, depois as do mesmo gênero/clima e por fim a
 * programação da estação (`programacao`, na ordem) e o resto do catálogo. Nunca repete `excluir` nem a própria `de`.
 */
export function continuacaoDaEstacao<T extends Item>(catalogo: T[], de: T | undefined, programacao: T[], excluir: ReadonlySet<string>, n = LOTE_ESTACAO): T[] {
  const usados = new Set(excluir);
  if (de) usados.add(de.id);
  const saida: T[] = [];
  const juntar = (lista: T[]) => {
    for (const f of lista) {
      if (saida.length >= n) return;
      if (usados.has(f.id)) continue;
      usados.add(f.id);
      saida.push(f);
    }
  };
  if (de) {
    juntar(catalogo.filter((f) => f.artistId === de.artistId));
    juntar(catalogo.filter((f) => (de.genre && f.genre === de.genre) || (de.mood && f.mood === de.mood)));
  }
  juntar(programacao);
  juntar(catalogo);
  return saida;
}
