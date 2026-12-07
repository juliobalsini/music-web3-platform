// Identidade do artista (#323): moods, "Soa como" e "Ouça primeiro". Regras puras (validação no servidor).

import { rotuloGenero } from "../radio/generos.ts";

export const MAX_MOODS = 5;
export const MAX_SOA_COMO = 5;
export const MAX_MOOD = 24;
export const MAX_REFERENCIA = 40;

/** Lista curada de moods (o artista pode somar moods livres até o total de 5). */
export const MOODS = ["noturno", "praia", "estrada", "chuva", "festa", "calmo", "intenso", "romântico", "nostálgico", "solar"] as const;

export type Identidade = { moods: string[]; soaComo: string[]; oucaPrimeiro: string | null };
export const IDENTIDADE_VAZIA: Identidade = { moods: [], soaComo: [], oucaPrimeiro: null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const limpar = (s: string) => s.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim();
const chave = (s: string) => s.toLocaleLowerCase("pt-BR");

/** Junta, apara e tira repetidos (sem diferenciar maiúsculas). Vazio some; acima de `max` caracteres → undefined. */
export function listaTexto(valores: unknown[], max: number): string[] | undefined {
  const r: string[] = [];
  for (const v of valores) {
    if (typeof v !== "string") continue;
    for (const parte of v.split(",")) {
      const t = limpar(parte);
      if (!t) continue;
      if (t.length > max) return undefined;
      if (!r.some((x) => chave(x) === chave(t))) r.push(t);
    }
  }
  return r;
}

export type IdentidadeForm = { ok: true; valor: Identidade } | { ok: false; erro: string };

/** Formulário da aba Artista: `moods` (caixas, repetível), `moods_livres` e `soa_como` (vírgulas), `ouca_primeiro`. */
export function parseIdentidadeForm(form: { get(nome: string): unknown; getAll(nome: string): unknown[] }): IdentidadeForm {
  const moodsBrutos = listaTexto([...form.getAll("moods"), form.get("moods_livres")], MAX_MOOD);
  if (!moodsBrutos) return { ok: false, erro: `Cada mood com até ${MAX_MOOD} caracteres.` };
  const moods = moodsBrutos.map(chave);
  if (moods.length > MAX_MOODS) return { ok: false, erro: `Escolha até ${MAX_MOODS} moods.` };
  const soaComo = listaTexto([form.get("soa_como")], MAX_REFERENCIA);
  if (!soaComo) return { ok: false, erro: `Cada referência com até ${MAX_REFERENCIA} caracteres.` };
  if (soaComo.length > MAX_SOA_COMO) return { ok: false, erro: `Use até ${MAX_SOA_COMO} referências em “Soa como”.` };
  const f = form.get("ouca_primeiro");
  if (f != null && f !== "" && (typeof f !== "string" || !UUID.test(f))) return { ok: false, erro: "Faixa inválida." };
  return { ok: true, valor: { moods, soaComo, oucaPrimeiro: typeof f === "string" && f ? f.toLowerCase() : null } };
}

/** Linha de `profiles` → Identidade (tolera colunas ausentes ou lixo). */
export function identidadeDaLinha(l: Record<string, unknown> | null | undefined): Identidade {
  if (!l) return IDENTIDADE_VAZIA;
  const arr = (v: unknown, max: number, n: number) => (Array.isArray(v) ? (listaTexto(v, max) ?? []).slice(0, n) : []);
  const f = l.ouca_primeiro;
  return {
    moods: arr(l.moods, MAX_MOOD, MAX_MOODS).map(chave),
    soaComo: arr(l.soa_como, MAX_REFERENCIA, MAX_SOA_COMO),
    oucaPrimeiro: typeof f === "string" && UUID.test(f) ? f.toLowerCase() : null,
  };
}

/** "Ouça primeiro": a faixa escolhida (se ainda publicada) ou a mais tocada (empate: a mais nova). */
export function faixaOucaPrimeiro<T extends { id: string; plays: number; createdAt: string }>(faixas: T[], escolhida: string | null): T | null {
  return (escolhida && faixas.find((f) => f.id === escolhida)) || [...faixas].sort((a, b) => b.plays - a.plays || b.createdAt.localeCompare(a.createdAt))[0] || null;
}

/** Gêneros do artista pelas faixas publicadas: os mais frequentes primeiro (até 3), com rótulo. */
export function generosDoArtista(faixas: { genre: string | null }[], limite = 3): string[] {
  const n = new Map<string, number>();
  for (const f of faixas) if (f.genre) n.set(f.genre, (n.get(f.genre) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, limite).map(([g]) => rotuloGenero(g) ?? g);
}

/** "Soa como": referência que é artista da radioOn (mesmo nome, sem diferenciar maiúsculas) vira link do perfil. */
export function ligarReferencias(refs: string[], artistas: { id: string; nome: string }[], proprio: string): { nome: string; id: string | null }[] {
  const mapa = new Map<string, string>();
  for (const a of artistas) if (a.id !== proprio && !mapa.has(chave(a.nome.trim()))) mapa.set(chave(a.nome.trim()), a.id);
  return refs.map((nome) => ({ nome, id: mapa.get(chave(nome)) ?? null }));
}

/** Populares (mais tocadas) e Lançamentos (mais novas, sem repetir a de "Ouça primeiro"). */
export function populares<T extends { id: string; plays: number; createdAt: string }>(faixas: T[], fora: string | null, limite = 5): T[] {
  return faixas.filter((f) => f.id !== fora).sort((a, b) => b.plays - a.plays || b.createdAt.localeCompare(a.createdAt)).slice(0, limite);
}
export function lancamentos<T extends { id: string; createdAt: string }>(faixas: T[], fora: string | null, limite = 5): T[] {
  return faixas.filter((f) => f.id !== fora).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limite);
}

/** Playlists no perfil: só públicas com ao menos uma faixa (nunca rascunho). */
export function playlistsDoPerfil<T extends { trackCount: number }>(lista: T[]): T[] {
  return lista.filter((p) => p.trackCount > 0);
}
