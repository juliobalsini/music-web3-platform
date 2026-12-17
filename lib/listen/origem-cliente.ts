// Origem do play no navegador (#427): a tela atual e se a sessão chegou nela por um link de fora.
import { origemDaTela, type OrigemEscuta } from "./origem";

const CHAVE = "radioon_chegada";
const COMPARTILHAVEIS = /^\/(faixa|playlist|album|perfil|story)\//;

/** Primeira página da aba vinda de fora (link compartilhado): guardada uma vez por sessão da aba. */
function chegada(): string | null {
  try {
    const salva = sessionStorage.getItem(CHAVE);
    if (salva !== null) return salva || null;
    let externo = !document.referrer;
    try {
      externo ||= new URL(document.referrer).origin !== location.origin;
    } catch {
      externo = true;
    }
    const valor = externo && COMPARTILHAVEIS.test(location.pathname) ? location.pathname : "";
    sessionStorage.setItem(CHAVE, valor);
    return valor || null;
  } catch {
    return null;
  }
}

export function origemAgora(): OrigemEscuta {
  if (typeof window === "undefined") return { origem: "outro", ref: null };
  return origemDaTela(location.pathname, location.search, chegada() === location.pathname);
}

/** Marca a chegada já no carregamento (antes de qualquer navegação interna). */
export function marcarChegada(): void {
  if (typeof window !== "undefined") chegada();
}
