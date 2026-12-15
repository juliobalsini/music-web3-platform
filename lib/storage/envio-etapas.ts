/**
 * Regras puras do envio em etapas (#386): título sugerido pelo nome do arquivo, picos da onda, rascunho local e o que
 * falta para seguir de etapa. Sem DOM: testado em tests/envio-etapas.test.ts.
 */

/** "noite-em-santa-teresa_master-final.wav" → "Noite em santa teresa" (tira extensão, numeração e sufixos de mix). */
export function tituloDoArquivo(nome: string): string {
  const t = nome
    .replace(/\.[^.]+$/, "")
    .replace(/^\s*\d{1,3}\s*[-_.)]+\s*/, "")
    .replace(/[_-]+(master|final|mix|mixagem|v\d+|demo)\b/gi, "")
    .replace(/[_]+|(?<=\S)-(?=\S)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (t || nome.replace(/\.[^.]+$/, "")).replace(/^./, (c) => c.toUpperCase()).slice(0, 200);
}

/** Picos (0–1) de um canal de áudio em `barras` faixas, normalizados pelo maior pico; mínimo 0,08 para a barra aparecer. */
export function picosDaOnda(amostras: ArrayLike<number>, barras = 64): number[] {
  const n = amostras.length;
  if (n === 0) return Array.from({ length: barras }, () => 0.08);
  const passo = n / barras;
  const picos: number[] = [];
  for (let b = 0; b < barras; b++) {
    const ini = Math.floor(b * passo);
    const fim = Math.max(ini + 1, Math.floor((b + 1) * passo));
    // Amostra no máximo ~2000 pontos por barra: leve mesmo em faixas longas.
    const salto = Math.max(1, Math.floor((fim - ini) / 2000));
    let max = 0;
    for (let i = ini; i < fim && i < n; i += salto) {
      const v = Math.abs(amostras[i]);
      if (v > max) max = v;
    }
    picos.push(max);
  }
  const topo = Math.max(...picos) || 1;
  return picos.map((p) => Math.max(0.08, p / topo));
}

export type Ficha = { composer: string; performers: string; album: string; label: string };
export const FICHA_VAZIA: Ficha = { composer: "", performers: "", album: "", label: "" };

/** O que sobrevive entre etapas e recargas (arquivos não: o navegador não deixa guardar). */
export type RascunhoEnvio = {
  modo: "single" | "album";
  titulo: string;
  tituloAlbum: string;
  tipoAlbum: "ep" | "album";
  genero: string | null;
  clima: string | null;
  ficha: Ficha;
};
export const RASCUNHO_VAZIO: RascunhoEnvio = { modo: "single", titulo: "", tituloAlbum: "", tipoAlbum: "ep", genero: null, clima: null, ficha: FICHA_VAZIA };
export const CHAVE_RASCUNHO = "radioon:rascunho-envio:v1";

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Lê o rascunho salvo, descartando campos inválidos (o localStorage é editável pelo usuário). */
export function lerRascunho(json: string | null): RascunhoEnvio | null {
  if (!json) return null;
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch {
    return null;
  }
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const f = (o.ficha && typeof o.ficha === "object" ? o.ficha : {}) as Record<string, unknown>;
  return {
    modo: o.modo === "album" ? "album" : "single",
    titulo: texto(o.titulo, 200),
    tituloAlbum: texto(o.tituloAlbum, 120),
    tipoAlbum: o.tipoAlbum === "album" ? "album" : "ep",
    genero: typeof o.genero === "string" && o.genero ? o.genero.slice(0, 40) : null,
    clima: typeof o.clima === "string" && o.clima ? o.clima.slice(0, 40) : null,
    ficha: { composer: texto(f.composer, 120), performers: texto(f.performers, 200), album: texto(f.album, 120), label: texto(f.label, 120) },
  };
}

/** Rascunho sem nada digitado nem escolhido: não vale a pena guardar nem anunciar "Rascunho salvo". */
export function rascunhoVazio(r: RascunhoEnvio): boolean {
  return !r.titulo.trim() && !r.tituloAlbum.trim() && !r.genero && !r.clima && !Object.values(r.ficha).some((x) => x.trim());
}

export const MIN_FAIXAS_ALBUM = 2;
export const MAX_FAIXAS_ALBUM = 20;

/** Etapa Áudio: o que falta para continuar (null = pode seguir). */
export function faltaNoAudio(
  modo: "single" | "album",
  dados: { temArquivo: boolean; titulo: string; tituloAlbum: string; faixas: { titulo: string }[] },
): string | null {
  if (modo === "single") {
    if (!dados.temArquivo) return "Escolha o arquivo de áudio.";
    if (!dados.titulo.trim()) return "Dê um título à faixa.";
    return null;
  }
  if (!dados.tituloAlbum.trim()) return "Dê um nome ao lançamento.";
  if (dados.faixas.length < MIN_FAIXAS_ALBUM) return `Adicione pelo menos ${MIN_FAIXAS_ALBUM} faixas.`;
  if (dados.faixas.length > MAX_FAIXAS_ALBUM) return `Máximo de ${MAX_FAIXAS_ALBUM} faixas por lançamento.`;
  if (dados.faixas.some((f) => !f.titulo.trim())) return "Dê um título a cada faixa.";
  return null;
}
