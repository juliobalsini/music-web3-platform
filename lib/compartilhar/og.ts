// Cartão player por conteúdo (#341, fatia 2): regras puras da chave da og:image no bucket.
// A imagem é desenhada no navegador do dono (lib/compartilhar/rasterizar.ts) e enviada ao B2 em covers/,
// prefixo que o proxy de áudio já serve com cache público (sem Worker novo nem chave nova).
import { createHash } from "node:crypto";

import type { CartaoDados } from "./cartao";

export type AlvoOg = "faixa" | "playlist" | "album" | "perfil";
export const ALVOS_OG: readonly AlvoOg[] = ["faixa", "playlist", "album", "perfil"];
/** Tabela e coluna do dono de cada alvo (og_path vive na própria linha do item). */
export const TABELA_OG: Record<AlvoOg, { tabela: string; dono: string }> = {
  faixa: { tabela: "tracks", dono: "artist_id" },
  playlist: { tabela: "playlists", dono: "curator_id" },
  album: { tabela: "albums", dono: "artist_id" },
  perfil: { tabela: "profiles", dono: "id" },
};
/** Teto do JPEG (o mesmo do cartão: WhatsApp ignora imagens grandes). */
export const OG_MAX_BYTES = 300 * 1024;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const RE_CHAVE = new RegExp(`^covers/(${UUID})/og-(faixa|playlist|album|perfil)-(${UUID})-([0-9a-f]{16})\\.jpg$`);

/**
 * Impressão do conteúdo do cartão: muda quando título, nomes, contagem ou capas (chaves do bucket) mudam.
 * `v` versiona o desenho: mudar o modelo do cartão regera todos na próxima visita do dono.
 */
export function impressaoOg(dados: CartaoDados, chavesCapas: readonly (string | null)[]): string {
  const semUrls = { ...dados, capa: undefined, capas: undefined, foto: undefined };
  return createHash("sha256").update(JSON.stringify({ v: 1, semUrls, chavesCapas })).digest("hex").slice(0, 16);
}

export function chaveOg(userId: string, alvo: AlvoOg, id: string, impressao: string): string {
  return `covers/${userId}/og-${alvo}-${id}-${impressao}.jpg`;
}

/** Só aceita chaves no formato gerado aqui (a coluna tem o mesmo check). */
export function ehChaveOg(v: unknown): v is string {
  return typeof v === "string" && RE_CHAVE.test(v);
}

/** Chave pertence ao dono e ao item? */
export function chaveOgDe(chave: string, userId: string, alvo: AlvoOg, id: string): boolean {
  const m = RE_CHAVE.exec(chave);
  return !!m && m[1] === userId && m[2] === alvo && m[3] === id;
}

// Cartão gerado no Actions (#385, item 2b): audio/stream/og/<alvo>-<id>-<impressão>.jpg (único prefixo que a chave de
// escrita do Actions alcança; o proxy já serve). A impressão no nome muda a URL quando o conteúdo muda (fura o cache do
// WhatsApp sem `?v=`).
const RE_AUTO = new RegExp(`^audio/stream/og/(faixa|playlist|album|perfil)-(${UUID})-([0-9a-f]{16})\\.jpg$`);

export function chaveOgAuto(alvo: AlvoOg, id: string, impressao: string): string {
  return `audio/stream/og/${alvo}-${id}-${impressao}.jpg`;
}

/** Chave automática válida e do item? */
export function chaveOgAutoDe(v: unknown, alvo: AlvoOg, id: string): v is string {
  const m = typeof v === "string" ? RE_AUTO.exec(v) : null;
  return !!m && m[1] === alvo && m[2] === id;
}

/** og:image do item: a do dono (og_path) vale mais; senão a gerada no Actions (og_auto); senão nenhuma. */
export function escolherChaveOg(linha: { og_path?: unknown; og_auto?: unknown; dono: string }, alvo: AlvoOg, id: string): string | null {
  if (ehChaveOg(linha.og_path) && chaveOgDe(linha.og_path, linha.dono, alvo, id)) return linha.og_path;
  return chaveOgAutoDe(linha.og_auto, alvo, id) ? linha.og_auto : null;
}
