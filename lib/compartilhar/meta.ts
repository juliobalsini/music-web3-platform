import type { Metadata } from "next";

/** Imagem estática da marca (1200x630) usada nas prévias até existir a og:image por conteúdo (#341, cartão player em lib/compartilhar/cartao.ts). */
export const IMAGEM_OG = { url: "/og.jpg", width: 1200, height: 630 } as const;

/**
 * Meta tags de compartilhamento (og + twitter summary_large_image) para faixa, playlist, álbum, perfil e story.
 * `imagem`: cartão player do conteúdo (URL absoluta do proxy, mesmo 1200x630); sem ela, a imagem da marca.
 */
export function metaCompartilhavel(opts: { titulo: string; caminho: string; descricao?: string; tipo?: "website" | "music.song" | "music.album" | "profile"; imagem?: string }): Metadata {
  const descricao = opts.descricao ?? "Ouça na radioOn: música independente, sem cadastro.";
  const imagem = { ...IMAGEM_OG, ...(opts.imagem ? { url: opts.imagem, type: "image/jpeg" } : {}), alt: opts.titulo };
  return {
    title: `${opts.titulo} · radioOn`,
    description: descricao,
    openGraph: { title: opts.titulo, description: descricao, type: opts.tipo === "profile" ? "profile" : opts.tipo === "music.album" ? "music.album" : "website", url: opts.caminho, siteName: "radioOn", images: [imagem] },
    twitter: { card: "summary_large_image", title: opts.titulo, description: descricao, images: [imagem.url] },
  };
}
