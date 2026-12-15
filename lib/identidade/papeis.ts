// Papéis como conquistas (#398): regras puras, testáveis. Todo mundo é Ouvinte; publicar a 1ª playlist pública faz
// Playlister; publicar a 1ª faixa faz Artista. A coluna `profiles.role` segue como compatibilidade (o envio já a troca
// para "artist" no servidor) e conta como conquista: quem já era artista ou playlister não perde o selo.

/** Ordem de exibição (igual ao seletor de identidades do perfil). */
export const PAPEIS = ["ouvinte", "artista", "playlister"] as const;
/** Hierarquia para o papel mais alto: Artista > Playlister > Ouvinte. */
const HIERARQUIA: readonly Papel[] = ["artista", "playlister", "ouvinte"];
export type Papel = (typeof PAPEIS)[number];

export const ROTULO_PAPEL: Record<Papel, string> = { ouvinte: "Ouvinte", playlister: "Playlister", artista: "Artista" };

export type FatosDoPapel = { role: string | null; faixasPublicadas: number; playlistsPublicas: number };

/** Papéis conquistados na ordem de exibição (Ouvinte sempre primeiro). */
export function derivarPapeis({ role, faixasPublicadas, playlistsPublicas }: FatosDoPapel): Papel[] {
  const papeis: Papel[] = ["ouvinte"];
  if (faixasPublicadas > 0 || role === "artist") papeis.push("artista");
  if (playlistsPublicas > 0 || role === "curator") papeis.push("playlister");
  return papeis;
}

/** Papel mais alto (o que aparece sob o nome na gaveta). */
export function papelMaisAlto(papeis: readonly Papel[]): Papel {
  return HIERARQUIA.find((p) => papeis.includes(p)) ?? "ouvinte";
}

/** Quem publica stories: artista ou playlister (conquistados), além das contas da plataforma. */
export const publicaConteudo = (papeis: readonly Papel[]) => papeis.some((p) => p !== "ouvinte");
