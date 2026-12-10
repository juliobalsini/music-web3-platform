import "server-only";

import { revalidateTag } from "next/cache";

/** Tag do cache do catálogo público (faixas, playlists, programas, álbuns, nomes e contagens) da Rádio. */
export const TAG_CATALOGO = "catalogo";

/**
 * Quem guarda o catálogo em memória (#354) se registra aqui. Fica no `globalThis` para valer entre os módulos
 * das páginas e das server actions do mesmo isolate.
 */
const chave = Symbol.for("radioon.catalogo.invalidadores");
const g = globalThis as unknown as Record<symbol, Set<() => void> | undefined>;
const invalidadores: Set<() => void> = (g[chave] ??= new Set());

export function aoMudarCatalogo(invalidar: () => void) {
  invalidadores.add(invalidar);
}

/**
 * Marca o catálogo como desatualizado depois de uma escrita (publicar, editar playlist, programa, perfil).
 * Limpa o cache em memória deste isolate (quem acabou de publicar vê na hora); os demais renovam em até 60 s.
 */
export function catalogoMudou() {
  for (const f of invalidadores) f();
  try {
    revalidateTag(TAG_CATALOGO, { expire: 0 });
  } catch {
    // Fora de uma requisição (testes): nada a invalidar.
  }
}
