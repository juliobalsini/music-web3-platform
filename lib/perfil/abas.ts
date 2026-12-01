// Perfil com identidades (#231): Ouvinte (todos), Artista (faixa publicada) e Playlister (playlist publicada). Regras puras.

export const ABAS_PERFIL = ["ouvinte", "artista", "playlister"] as const;
export type AbaPerfil = (typeof ABAS_PERFIL)[number];

export const ROTULO_ABA: Record<AbaPerfil, string> = { ouvinte: "Ouvinte", artista: "Artista", playlister: "Playlister" };

/** Chave do aparelho com a última aba do próprio perfil. */
export const CHAVE_ABA = "radioon:aba-perfil";

/** Valor de `?aba=` ou do aparelho → aba conhecida; "voce" (nome antigo) vira Ouvinte; resto → null. */
export function lerAba(v: unknown, permitidas: readonly AbaPerfil[] = ABAS_PERFIL): AbaPerfil | null {
  const s = Array.isArray(v) ? v[0] : v;
  const id = s === "voce" ? "ouvinte" : s;
  return typeof id === "string" && (permitidas as readonly string[]).includes(id) ? (id as AbaPerfil) : null;
}

/**
 * Perfil público: só abas com lado público (Ouvinte com gêneros preferidos de perfil público; Artista com faixas;
 * Playlister com playlists publicadas). Nunca aba vazia.
 */
export function abasPublicas(t: { gostos: number; faixas: number; playlists: number }): AbaPerfil[] {
  return ABAS_PERFIL.filter((a) => (a === "ouvinte" ? t.gostos > 0 : a === "artista" ? t.faixas > 0 : t.playlists > 0));
}

/** Aba inicial do perfil público: a pedida (se existir); senão Artista, Playlister e Ouvinte, nesta ordem. */
export function abaInicialPublica(abas: readonly AbaPerfil[], pedida: unknown): AbaPerfil | null {
  return lerAba(pedida, abas) ?? (["artista", "playlister", "ouvinte"] as const).find((a) => abas.includes(a)) ?? null;
}

/** Playlist do playlister: escutas = soma das escutas válidas das faixas dela (não há escuta por playlist). */
export function escutasDaPlaylist(faixas: readonly string[], plays: ReadonlyMap<string, number>): number {
  return faixas.reduce((n, id) => n + (plays.get(id) ?? 0), 0);
}
