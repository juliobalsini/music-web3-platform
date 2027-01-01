/* eslint-disable @next/next/no-img-element -- logo estático pequeno; sem otimizador de imagem (cota). */
type LogoProps = {
  className?: string;
  alt?: string;
  /** Logo que abre a página (abertura): baixa com prioridade alta, por ser o maior elemento da 1ª pintura. */
  prioridade?: boolean;
};

/**
 * Logo do gramofone (recortado do cartão da marca, fundo transparente). No tema claro troca para a variante com
 * "radio" em marinho (scripts/brand/gerar-logo-claro.mjs); a troca é só CSS (app/globals.css, `.logo-*`), e a
 * variante escondida usa `loading="lazy"` para não ser baixada à toa. WebP sem perda (scripts/brand/gerar-logo-webp.mjs);
 * os PNG ficam para os cartões OG.
 */
export function Logo({ className, alt = "radioOn", prioridade = false }: LogoProps) {
  const cls = `${className ?? "h-24 w-auto"} select-none`;
  return (
    <>
      <img
        src="/brand/logo.webp"
        alt={alt}
        width={385}
        height={270}
        fetchPriority={prioridade ? "high" : undefined}
        className={`logo-escuro ${cls}`} />
      <img src="/brand/logo-claro.webp" alt={alt} width={385} height={270} loading="lazy" className={`logo-claro ${cls}`} />
    </>
  );
}
