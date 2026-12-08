// Lista de playlists com capinha (Biblioteca, #338 item 4): filtro e subtítulo, regras puras.

export type FiltroPlaylists = "todas" | "publicadas" | "rascunhos";
export const FILTROS: readonly FiltroPlaylists[] = ["todas", "publicadas", "rascunhos"];

export function filtrarPlaylists<T extends { is_public: boolean }>(lista: T[], filtro: FiltroPlaylists): T[] {
  if (filtro === "publicadas") return lista.filter((p) => p.is_public);
  if (filtro === "rascunhos") return lista.filter((p) => !p.is_public);
  return lista;
}

export function subtituloPlaylist(publica: boolean, faixas: number): string {
  const n = `${faixas} ${faixas === 1 ? "faixa" : "faixas"}`;
  return publica ? `Publicada · ${n}` : faixas > 0 ? `Rascunho · ${n}` : "Rascunho";
}
