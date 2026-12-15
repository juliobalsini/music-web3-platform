/**
 * Figurinhas interativas do story (#387, fatia 3): enquete de 2 opções (votos no servidor, 1 por pessoa) e contagem
 * regressiva (conta ao vivo no visualizador). Não viram pixels na imagem publicada: ficam em `stories.interativo` (jsonb)
 * e são desenhadas por cima da imagem, na mesma posição do palco (unidades 1080 × 1920). Regras puras, testáveis sem DOM.
 */

import { ALTURA, LARGURA } from "./editor.ts";
import type { Caixa, Posicao, Variante } from "./figurinhas.ts";

export const MAX_PERGUNTA = 60;
export const MAX_OPCAO = 24;
export const MAX_TITULO_CONTAGEM = 32;
/** A contagem aceita datas até 1 ano à frente. */
export const MAX_CONTAGEM_MS = 366 * 24 * 3600 * 1000;

type Base = Posicao & { variante: Variante };
export type EnqueteStory = Base & { tipo: "enquete"; pergunta: string; opcoes: [string, string] };
export type ContagemStory = Base & { tipo: "contagem"; titulo: string; /** Data e hora do lançamento (ISO, UTC). */ alvo: string };
export type Interativo = EnqueteStory | ContagemStory;
export type TipoInterativo = Interativo["tipo"];

/** viewBox dos desenhos do pacote (`FigurinhaEnquete`, `FigurinhaContagem`). */
export const VIEWBOX_INTERATIVO: Record<TipoInterativo, [number, number]> = { enquete: [296, 176], contagem: [296, 156] };
const LARGURA_NO_PALCO = 760;

export function caixaInterativo(tipo: TipoInterativo): Caixa {
  const [w, h] = VIEWBOX_INTERATIVO[tipo];
  return { largura: LARGURA_NO_PALCO, altura: Math.round((LARGURA_NO_PALCO * h) / w) };
}

/** Área de cada opção da enquete no desenho, em fração da caixa (para os botões de voto por cima do SVG). */
export function areaOpcao(i: 0 | 1): { left: number; top: number; width: number; height: number } {
  const [w, h] = VIEWBOX_INTERATIVO.enquete;
  return { left: 20 / w, top: (64 + i * 52) / h, width: 256 / w, height: 42 / h };
}

export const VARIANTE_INTERATIVO: Record<TipoInterativo, Variante> = { enquete: "claro", contagem: "escuro" };

/** Entra um pouco abaixo do centro, reto. */
export function interativoNovo(dados: { tipo: "enquete"; pergunta: string; opcoes: [string, string] } | { tipo: "contagem"; titulo: string; alvo: string }): Interativo {
  return { ...dados, variante: VARIANTE_INTERATIVO[dados.tipo], x: LARGURA / 2, y: Math.round(ALTURA * 0.62), escala: 1, rotacao: 0 };
}

/** Tempo até o alvo, em dias, horas, minutos e segundos (tudo zero quando já chegou). */
export function restante(alvo: string, agora: number): { dias: number; horas: number; min: number; seg: number; chegou: boolean } {
  const ms = Date.parse(alvo) - agora;
  if (!Number.isFinite(ms) || ms <= 0) return { dias: 0, horas: 0, min: 0, seg: 0, chegou: true };
  const s = Math.floor(ms / 1000);
  return { dias: Math.min(99, Math.floor(s / 86400)), horas: Math.floor((s % 86400) / 3600), min: Math.floor((s % 3600) / 60), seg: s % 60, chegou: false };
}

/** Percentuais inteiros das 2 opções, somando 100 (sem votos: 0 e 0). */
export function percentuais(votos: readonly [number, number]): [number, number] {
  const total = votos[0] + votos[1];
  if (total <= 0) return [0, 0];
  const a = Math.round((votos[0] / total) * 100);
  return [a, 100 - a];
}

/** `datetime-local` (hora do aparelho) → ISO UTC; inválido → null. */
export function dataLocalParaIso(valor: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valor)) return null;
  const t = new Date(valor).getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

/** ISO → valor de `datetime-local` na hora do aparelho (para reabrir o formulário). */
export function isoParaDataLocal(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const VARIANTES: readonly Variante[] = ["escuro", "claro", "ambar"];
const num = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "").slice(0, max + 1);

/**
 * Valida a figurinha interativa enviada pelo editor (no servidor, ao publicar). Ausente → `null`. Só os campos conhecidos
 * passam adiante (nada extra entra no jsonb). `agora` nulo: não confere a janela da data (leitura do banco).
 */
export function parseInterativo(raw: unknown, agora: number | null): { ok: true; value: Interativo | null } | { ok: false; error: string } {
  if (raw == null) return { ok: true, value: null };
  if (typeof raw !== "object") return { ok: false, error: "figurinha interativa inválida" };
  const b = raw as Record<string, unknown>;
  if (!num(b.x, 0, LARGURA) || !num(b.y, 0, ALTURA) || !num(b.escala, 0.4, 4) || !num(b.rotacao, -7, 7)) return { ok: false, error: "posição da figurinha inválida" };
  const variante = VARIANTES.includes(b.variante as Variante) ? (b.variante as Variante) : null;
  if (!variante) return { ok: false, error: "cor da figurinha inválida" };
  const pos = { x: Math.round(b.x as number), y: Math.round(b.y as number), escala: Math.round((b.escala as number) * 1000) / 1000, rotacao: Math.round((b.rotacao as number) * 1000) / 1000, variante };
  if (b.tipo === "enquete") {
    const pergunta = texto(b.pergunta, MAX_PERGUNTA);
    if (pergunta.length > MAX_PERGUNTA) return { ok: false, error: `pergunta de até ${MAX_PERGUNTA} caracteres` };
    if (!Array.isArray(b.opcoes) || b.opcoes.length !== 2) return { ok: false, error: "a enquete tem 2 opções" };
    const opcoes = b.opcoes.map((o) => texto(o, MAX_OPCAO)) as [string, string];
    if (opcoes.some((o) => !o)) return { ok: false, error: "escreva as 2 opções" };
    if (opcoes.some((o) => o.length > MAX_OPCAO)) return { ok: false, error: `opções de até ${MAX_OPCAO} caracteres` };
    return { ok: true, value: { tipo: "enquete", pergunta, opcoes, ...pos } };
  }
  if (b.tipo === "contagem") {
    const titulo = texto(b.titulo, MAX_TITULO_CONTAGEM);
    if (!titulo) return { ok: false, error: "dê um nome ao lançamento" };
    if (titulo.length > MAX_TITULO_CONTAGEM) return { ok: false, error: `nome de até ${MAX_TITULO_CONTAGEM} caracteres` };
    const t = typeof b.alvo === "string" ? Date.parse(b.alvo) : NaN;
    if (!Number.isFinite(t)) return { ok: false, error: "escolha uma data no futuro" };
    if (agora !== null && t <= agora) return { ok: false, error: "escolha uma data no futuro" };
    if (agora !== null && t > agora + MAX_CONTAGEM_MS) return { ok: false, error: "escolha uma data em até 1 ano" };
    return { ok: true, value: { tipo: "contagem", titulo, alvo: new Date(t).toISOString(), ...pos } };
  }
  return { ok: false, error: "figurinha interativa inválida" };
}

/** Lê o jsonb do banco (já validado ao publicar); qualquer formato estranho vira `null` em vez de quebrar o story. */
export function interativoDoBanco(v: unknown): Interativo | null {
  if (!v || typeof v !== "object") return null;
  const r = parseInterativo(v, null);
  return r.ok ? r.value : null;
}

/** Opção do voto no pedido (0 ou 1). */
export const opcaoValida = (v: unknown): v is 0 | 1 => v === 0 || v === 1;
