// Equalizador ao vivo (#232): 10 bandas no padrão clássico + pré-amplificação. Regras puras (player, painel e servidor).

/** Frequências centrais (Hz). A 1ª é prateleira grave, a última prateleira aguda; as demais, picos. */
export const FREQS_EQ = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000] as const;
export const BANDAS = FREQS_EQ.length;
/** Faixa de ajuste (dB) de cada banda e do pré. */
export const MIN_DB = -12;
export const MAX_DB = 12;
/** Personalizados guardados (conta ou aparelho). */
export const MAX_SALVOS = 3;
export const MAX_NOME_EQ = 20;

export type AjusteEq = { pre: number; ganhos: number[] };
export type Salvo = AjusteEq & { nome: string };

export const PREDEFINICOES = ["padrao", "graves", "vocal", "acustico", "rock", "eletronica", "noite"] as const;
export type Predefinicao = (typeof PREDEFINICOES)[number];
/** "manual" = curva ajustada à mão (ou um personalizado aplicado). */
export type ModoEq = Predefinicao | "manual";
export const MODOS_EQ = [...PREDEFINICOES, "manual"] as const;

export const NOME_PREDEFINICAO: Record<Predefinicao, string> = {
  padrao: "Padrão",
  graves: "Graves+",
  vocal: "Vocal",
  acustico: "Acústico",
  rock: "Rock",
  eletronica: "Eletrônico",
  noite: "Noite",
};

/** Curvas moderadas; o pré negativo compensa os reforços (o limitador do player evita clipping). */
export const CURVAS: Record<Predefinicao, AjusteEq & { compressao?: boolean }> = {
  padrao: { pre: 0, ganhos: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  graves: { pre: -3, ganhos: [6, 5, 3, 1, 0, 0, 0, 0, 0, 0] },
  vocal: { pre: -2, ganhos: [-2, -1, 0, 2, 4, 4, 3, 1, 0, 0] },
  acustico: { pre: -1.5, ganhos: [3, 2, 1, 0, 1, 1, 2, 2, 1, 1] },
  rock: { pre: -2.5, ganhos: [5, 3, -1, -2, -1, 1, 3, 4, 4, 4] },
  eletronica: { pre: -3, ganhos: [6, 5, 1, 0, -1, 1, 0, 2, 4, 5] },
  // Noite: menos agudo e compressão leve (volume baixo sem sustos).
  noite: { pre: 0, ganhos: [2, 1, 0, 0, 0, 0, -1, -2, -3, -3], compressao: true },
};

export const PLANO: AjusteEq = { pre: 0, ganhos: new Array(BANDAS).fill(0) };

/** dB limitado à faixa, em passos de 0,5. */
export function limitarDb(v: number): number {
  return Math.round(Math.min(MAX_DB, Math.max(MIN_DB, v)) * 2) / 2;
}

function ehNumero(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

/** Curva vinda do cliente ou do banco: 10 números na faixa, pré idem; resto → null. */
export function sanearAjuste(v: unknown): AjusteEq | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (!ehNumero(o.pre) || !Array.isArray(o.ganhos) || o.ganhos.length !== BANDAS || !o.ganhos.every(ehNumero)) return null;
  return { pre: limitarDb(o.pre), ganhos: (o.ganhos as number[]).map(limitarDb) };
}

/** Nome do personalizado: trim, espaços colapsados, 1–20 caracteres. */
export function sanearNomeEq(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  return s.length >= 1 && s.length <= MAX_NOME_EQ ? s : null;
}

/** Personalizados: até 3, nomes válidos e únicos (sem diferenciar maiúsculas). */
export function sanearSalvos(v: unknown): Salvo[] | null {
  if (!Array.isArray(v)) return null;
  const r: Salvo[] = [];
  for (const x of v) {
    const a = sanearAjuste(x);
    const nome = sanearNomeEq((x as { nome?: unknown } | null)?.nome);
    if (a && nome && !r.some((s) => s.nome.toLowerCase() === nome.toLowerCase())) r.push({ nome, ...a });
  }
  return r.slice(0, MAX_SALVOS);
}

/** Valor salvo do modo; os nomes do equalizador antigo de 3 bandas viram o mais próximo. */
export function lerModoEq(v: unknown): ModoEq | null {
  const antigo: Record<string, ModoEq> = { plano: "padrao", voz: "vocal", agudos: "padrao" };
  const id = typeof v === "string" ? (antigo[v] ?? v) : null;
  return id && (MODOS_EQ as readonly string[]).includes(id) ? (id as ModoEq) : null;
}

/** Curva em uso (manual → a guardada) e se a compressão leve liga. */
export function ajusteAtivo(modo: ModoEq, manual: AjusteEq): AjusteEq & { compressao: boolean } {
  if (modo === "manual") return { ...manual, compressao: false };
  const c = CURVAS[modo];
  return { pre: c.pre, ganhos: c.ganhos, compressao: !!c.compressao };
}

/** Curva neutra (não precisa do Web Audio para o EQ). */
export function ehPlano(a: AjusteEq & { compressao?: boolean }): boolean {
  return !a.compressao && a.pre === 0 && a.ganhos.every((g) => g === 0);
}

/** Salvar um personalizado: substitui o de mesmo nome; com 3 diferentes, recusa (null). */
export function salvarPersonalizado(lista: readonly Salvo[], nome: string, a: AjusteEq): Salvo[] | null {
  const limpo = sanearNomeEq(nome);
  if (!limpo) return null;
  const i = lista.findIndex((s) => s.nome.toLowerCase() === limpo.toLowerCase());
  const novo = { nome: limpo, pre: limitarDb(a.pre), ganhos: a.ganhos.map(limitarDb) };
  if (i >= 0) return lista.map((s, k) => (k === i ? novo : s));
  return lista.length >= MAX_SALVOS ? null : [...lista, novo];
}

/**
 * Curva aproximada para desenhar (dB em `n` pontos de 20 Hz a 20 kHz, escala log): soma de sinos em oitavas
 * em torno de cada banda (prateleiras seguem até a ponta) + pré. Só para a tela; o som usa os filtros reais.
 */
export function curvaEq(a: AjusteEq, n = 64): { freq: number; db: number }[] {
  const lmin = Math.log2(20);
  const lmax = Math.log2(20000);
  return Array.from({ length: n }, (_, i) => {
    const l = lmin + ((lmax - lmin) * i) / (n - 1);
    let db = a.pre;
    a.ganhos.forEach((g, k) => {
      const lf = Math.log2(FREQS_EQ[k]);
      const d = k === 0 ? Math.max(0, l - lf) : k === BANDAS - 1 ? Math.max(0, lf - l) : Math.abs(l - lf);
      db += g * Math.exp(-(d * d) / (2 * 0.45 * 0.45));
    });
    return { freq: 2 ** l, db: Math.round(db * 10) / 10 };
  });
}

/** Rótulo curto da frequência: 60, 170, 1k, 16k. */
export function rotuloFreq(f: number): string {
  return f >= 1000 ? `${f / 1000}k` : String(f);
}

/** Texto do valor para leitor de tela: "+3 dB", "−1,5 dB", "0 dB". */
export function textoDb(v: number): string {
  const s = Math.abs(v).toLocaleString("pt-BR");
  return v > 0 ? `+${s} dB` : v < 0 ? `−${s} dB` : "0 dB";
}

/**
 * Monta o grafo Web Audio? Só com grafo já existente ou EQ ativo. Com EQ plano o som vai direto pelo `<audio>` (o
 * volume só atenua): o AudioContext pode ser suspenso com a tela apagada e calar a rádio no meio da faixa (#385), então
 * o reforço da normalização (> 1) deixou de justificar o grafo.
 */
export function montarGrafo(x: { existe: boolean; lin: number; plano: boolean }): boolean {
  return x.existe || !x.plano;
}
