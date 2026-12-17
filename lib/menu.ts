export type AcaoMinhaRadio = { href: string; label: string; icone: "enviar" | "playlists"; destaque?: boolean };

/** Atalhos de papel dentro de "Minha rádio" (a navegação inferior só tem 3 abas). */
export function acoesMinhaRadio(role: string | null): AcaoMinhaRadio[] {
  if (role === "artist") return [{ href: "/enviar", label: "Enviar música", icone: "enviar", destaque: true }];
  if (role === "curator") return [{ href: "/curador", label: "Minhas playlists", icone: "playlists", destaque: true }];
  // Sem tela de escolher perfil (#398): todo mundo é Ouvinte; qualquer conta cria playlists (Perfil → Minhas playlists, botão +).
  return [];
}

/**
 * Links antigos dos chips da Rádio (`/?f=`), que saíram na #432: o conteúdo de cada um vive no Explorar.
 * Devolve o destino do redirecionamento ou null (sem filtro: fica na Rádio).
 */
export function destinoFiltroAntigo(v: string | string[] | undefined): string | null {
  const x = Array.isArray(v) ? v[0] : v;
  if (x === "faixas") return "/explorar#todas-as-faixas";
  if (x === "albuns") return "/explorar#albuns";
  if (x === "playlists" || x === "stories") return "/explorar";
  return null;
}

export const ABAS = [
  { id: "descobertas", label: "Descobertas" },
  { id: "alta", label: "Em alta" },
  { id: "novidades", label: "Novidades" },
] as const;
export type Aba = (typeof ABAS)[number]["id"];

/** Aba vizinha para o gesto de arrastar (sem dar a volta). */
export function abaVizinha(atual: Aba, passo: 1 | -1): Aba {
  const i = ABAS.findIndex((a) => a.id === atual);
  return ABAS[Math.min(ABAS.length - 1, Math.max(0, i + passo))].id;
}

/** Gesto horizontal: devolve +1 (próxima), -1 (anterior) ou 0. Exige deslocamento claro e mais horizontal que vertical. */
export function direcaoDoGesto(dx: number, dy: number, minimo = 50): 1 | -1 | 0 {
  if (Math.abs(dx) < minimo || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

export function lerAba(v: string | string[] | undefined): Aba | null {
  const x = Array.isArray(v) ? v[0] : v;
  return ABAS.find((a) => a.id === x)?.id ?? null;
}
