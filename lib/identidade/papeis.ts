// Papéis como conquistas (#398): regras puras, testáveis. Todo mundo é Ouvinte; publicar a 1ª playlist pública faz
// Playlister; publicar a 1ª faixa faz Artista. A coluna `profiles.role` segue como compatibilidade (o envio já a troca
// para "artist" no servidor) e conta como conquista: quem já era artista ou playlister não perde o selo.

export const PAPEIS = ["ouvinte", "playlister", "artista"] as const;
export type Papel = (typeof PAPEIS)[number];

export const ROTULO_PAPEL: Record<Papel, string> = { ouvinte: "Ouvinte", playlister: "Playlister", artista: "Artista" };

export type FatosDoPapel = { role: string | null; faixasPublicadas: number; playlistsPublicas: number };

/** Papéis conquistados, do mais básico ao mais alto (Ouvinte sempre primeiro). */
export function derivarPapeis({ role, faixasPublicadas, playlistsPublicas }: FatosDoPapel): Papel[] {
  const papeis: Papel[] = ["ouvinte"];
  if (playlistsPublicas > 0 || role === "curator") papeis.push("playlister");
  if (faixasPublicadas > 0 || role === "artist") papeis.push("artista");
  return papeis;
}

/** Papel mais alto (o que aparece sob o nome na gaveta). */
export function papelMaisAlto(papeis: readonly Papel[]): Papel {
  return [...PAPEIS].reverse().find((p) => papeis.includes(p)) ?? "ouvinte";
}

/** Quem publica stories: artista ou playlister (conquistados), além das contas da plataforma. */
export const publicaConteudo = (papeis: readonly Papel[]) => papeis.some((p) => p !== "ouvinte");
