// Preferências da pessoa (Configurações). Regras puras: valores padrão, saneamento e mescla.
// Aparelho = localStorage; conta = tabela user_settings (escrita só pelo servidor).

import { lerModoEq, PLANO, sanearAjuste, sanearSalvos, type AjusteEq, type ModoEq, type Salvo } from "../player/eq.ts";
import { CLIMAS, GENEROS, type ClimaId, type GeneroId } from "../radio/generos.ts";

/**
 * Temas (#232): Original (preto neutro, padrão), Grafite (cinza grafite mais claro) e Azul On (marinho da
 * marca). Paletas completas em app/globals.css (`data-tema`); o âmbar #E89A3C é fixo em todos.
 * Temas antigos (escuro, claro, auto) e a "cor de destaque" saíram: quem usava volta ao Original.
 */
export const TEMAS = ["original", "grafite", "azul"] as const;
export type Tema = (typeof TEMAS)[number];

/** Seus gostos: até 5 gêneros da lista fixa ("outro" não conta como gosto). */
export const MAX_GOSTOS = 5;
export const GENEROS_GOSTO = GENEROS.filter((g) => g.id !== "outro").map((g) => g.id) as GeneroId[];

/** Climas preferidos (perfil de ouvinte): até 3 da lista fixa; a Home sobe as seleções deles depois dos gêneros. */
export const MAX_CLIMAS = 3;
export const CLIMAS_GOSTO = CLIMAS.map((c) => c.id) as ClimaId[];

/** Modo descoberta: quanto a pessoa quer ouvir de artistas novos (Familiar ↔ Novo). */
export const DESCOBERTAS = ["familiar", "equilibrio", "novo"] as const;
export type Descoberta = (typeof DESCOBERTAS)[number];

/** Primeiro acesso: pede até 3 gêneros (pulável); em Configurações dá para chegar a 5. */
export const GOSTOS_INICIO = 3;

/** Para onde vai quem termina o primeiro acesso: artista direto para enviar música; os demais, a Home. */
export function destinoInicio(_role?: string | null): "/" {
  // #456: entrou, dá play; todo perfil começa na Rádio.
  return "/";
}

/** Lista de gostos saneada: só ids conhecidos, sem repetição, na ordem escolhida, no máx. 5; não-lista → null. */
export function sanearGostos(v: unknown): GeneroId[] | null {
  if (!Array.isArray(v)) return null;
  const r: GeneroId[] = [];
  for (const x of v) if (typeof x === "string" && (GENEROS_GOSTO as string[]).includes(x) && !r.includes(x as GeneroId)) r.push(x as GeneroId);
  return r.slice(0, MAX_GOSTOS);
}

/** Lista de climas saneada (mesmas regras dos gostos, até 3); não-lista → null. */
export function sanearClimas(v: unknown): ClimaId[] | null {
  if (!Array.isArray(v)) return null;
  const r: ClimaId[] = [];
  for (const x of v) if (typeof x === "string" && (CLIMAS_GOSTO as string[]).includes(x) && !r.includes(x as ClimaId)) r.push(x as ClimaId);
  return r.slice(0, MAX_CLIMAS);
}

export type Preferencias = {
  /** Reprodução: volume parecido entre faixas (ganho só no player). */
  normalizar: boolean;
  /** Reprodução: ao fim da faixa, toca a próxima da fila. */
  continua: boolean;
  /** Som: equalizador (predefinição ou "manual"; só com o áudio do proxy, que responde CORS). */
  eq: ModoEq;
  /** Som: curva manual (10 bandas + pré). */
  eqManual: AjusteEq;
  /** Som: até 3 personalizados com nome. */
  eqSalvos: Salvo[];
  /** Reprodução: stories abrem com som. */
  somStories: boolean;
  /** Dados: não pré-carrega o próximo story nem baixa o áudio de story antes de pedir som. */
  economia: boolean;
  /** Privacidade: página de perfil visível a outras pessoas. */
  perfilPublico: boolean;
  /** Privacidade: "Mostrar meu perfil de ouvinte" (#405): artistas, músicas e gêneros no perfil público e lugar em Fãs. */
  mostrarOuvindo: boolean;
  /** Artista: story de bio automático visível na Home e no Explorar. */
  storyBio: boolean;
  /** Seus gostos: gêneros preferidos (a Home mostra as seleções deles primeiro). */
  gostos: GeneroId[];
  /** Perfil de ouvinte: climas preferidos. */
  climas: ClimaId[];
  /** Perfil de ouvinte: modo descoberta. */
  descoberta: Descoberta;
  /** Aparência: Original, Grafite ou Azul On. */
  tema: Tema;
  /** Aparência: texto um pouco maior em todo o app. */
  textoMaior: boolean;
  /** Aparência: corta animações e transições (além do "reduzir movimento" do sistema). */
  reduzirAnimacoes: boolean;
};

export const PADRAO: Preferencias = {
  normalizar: true,
  continua: true,
  eq: "padrao",
  eqManual: PLANO,
  eqSalvos: [],
  somStories: true,
  economia: false,
  perfilPublico: true,
  mostrarOuvindo: true,
  storyBio: true,
  gostos: [],
  climas: [],
  descoberta: "equilibrio",
  tema: "original",
  textoMaior: false,
  reduzirAnimacoes: false,
};

export const CHAVES = Object.keys(PADRAO) as (keyof Preferencias)[];

function ehTema(v: unknown): v is Tema {
  return typeof v === "string" && (TEMAS as readonly string[]).includes(v);
}

function ehDescoberta(v: unknown): v is Descoberta {
  return typeof v === "string" && (DESCOBERTAS as readonly string[]).includes(v);
}

/** Validador por chave de lista fechada; as demais são booleanas. */
const LISTAS: Partial<Record<keyof Preferencias, (v: unknown) => boolean>> = { tema: ehTema, descoberta: ehDescoberta };

/** Só as chaves conhecidas, com o tipo do padrão (tema, eq e descoberta: só da lista; gostos: lista saneada); o resto é descartado (cliente ou banco). */
export function sanear(entrada: unknown): Partial<Preferencias> {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return {};
  const o = entrada as Record<string, unknown>;
  const r: Record<string, unknown> = {};
  for (const k of CHAVES) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
    const v = o[k];
    if (k === "eq") {
      const m = lerModoEq(v);
      if (m) r[k] = m;
      continue;
    }
    if (k === "eqManual" || k === "eqSalvos") {
      const e = k === "eqManual" ? sanearAjuste(v) : sanearSalvos(v);
      if (e) r[k] = e;
      continue;
    }
    if (k === "gostos" || k === "climas") {
      const g = k === "gostos" ? sanearGostos(v) : sanearClimas(v);
      if (g) r[k] = g;
      continue;
    }
    const valido = LISTAS[k];
    if (valido ? valido(v) : typeof v === "boolean") r[k] = v;
  }
  return r as Partial<Preferencias>;
}

/** Cor da barra do navegador (meta theme-color) e do PWA para cada tema: o fundo da página. */
export const COR_BARRA: Record<Tema, string> = { original: "#0b0b0d", grafite: "#1f2024", azul: "#00112a" };

/** Atributos aplicados em <html> pela aparência (lidos pelo CSS de app/globals.css). Original = sem atributo. */
export function atributosAparencia(p: Pick<Preferencias, "tema" | "textoMaior" | "reduzirAnimacoes">) {
  return {
    "data-tema": p.tema === "original" ? null : p.tema,
    "data-texto": p.textoMaior ? "maior" : null,
    "data-movimento": p.reduzirAnimacoes ? "reduzido" : null,
  } as const;
}

/** Padrão ← parcial(is), da esquerda para a direita (a última vence). */
export function mesclar(...partes: unknown[]): Preferencias {
  return Object.assign({}, PADRAO, ...partes.map(sanear));
}

/** Confirmação final de "Excluir conta": a pessoa digita EXCLUIR (sem diferenciar maiúsculas). */
export const PALAVRA_EXCLUIR = "EXCLUIR";
export function confirmouExclusao(texto: unknown): boolean {
  return typeof texto === "string" && texto.trim().toUpperCase() === PALAVRA_EXCLUIR;
}

/** Nome exibido: trim, espaços colapsados, 1–80 caracteres (mesma checagem do banco). */
export function parseNome(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  return s.length >= 1 && s.length <= 80 ? s : null;
}

/** E-mail: forma simples (o Supabase confirma por link no endereço novo). */
export function parseEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

export const NOME_EXCLUIDA = "Conta excluída";

/** E-mail substituto da conta excluída (anonimização; domínio reservado, nunca entrega). */
export function emailAnonimo(userId: string): string {
  return `excluida-${userId}@radioon.invalid`;
}
