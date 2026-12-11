// Rodízio ponderado (#271, itens 5 e 6). Regras puras e determinísticas a partir de uma semente: o servidor e a
// hidratação no navegador chegam à mesma ordem (a semente vem do servidor), e cada visita nova traz outra ordem.

/** Gerador pseudoaleatório pequeno (mulberry32): mesma semente → mesma sequência em [0, 1). */
export function gerador(semente: number): () => number {
  let a = semente >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sorteio ponderado sem reposição (Efraimidis–Spirakis): chave = u^(1/peso), maior chave primeiro. Peso maior sobe
 * mais vezes, mas qualquer item com peso > 0 pode abrir a lista. Peso ≤ 0 vai para o fim, na ordem original.
 */
export function embaralharPonderado<T>(itens: readonly T[], peso: (item: T) => number, aleatorio: () => number): T[] {
  return itens
    .map((item, i) => {
      const w = peso(item);
      const u = aleatorio();
      return { item, i, chave: w > 0 ? Math.pow(u || Number.MIN_VALUE, 1 / w) : -1 };
    })
    .sort((a, b) => b.chave - a.chave || a.i - b.i)
    .map((x) => x.item);
}

const DIA = 24 * 3600 * 1000;

/** Pesos do rodízio das bios (#271, item 5). */
export const PESO_BIO = { artistaNovo: 3, lancouNaSemana: 2 } as const;
export const ARTISTA_NOVO_DIAS = 14;
export const LANCOU_DIAS = 7;

/**
 * Peso de um story de bio numa visita: artista cadastrado há até 14 dias e quem publicou faixa nos últimos 7 dias
 * sobem (os bônus se multiplicam). Bio já vista desce de vez: o sorteio é feito à parte, depois das não vistas.
 */
export function pesoDaBio(s: { createdAt: string; bio?: { desde?: string | null } }, agora: number): number {
  let p = 1;
  const desde = s.bio?.desde ? Date.parse(s.bio.desde) : NaN;
  if (desde <= agora && agora - desde < ARTISTA_NOVO_DIAS * DIA) p *= PESO_BIO.artistaNovo;
  const ultima = Date.parse(s.createdAt);
  if (ultima <= agora && agora - ultima < LANCOU_DIAS * DIA) p *= PESO_BIO.lancouNaSemana;
  return p;
}

/** Semente de uma visita a partir do instante do servidor (ms): muda a cada requisição. */
export const sementeDaVisita = (agora: number) => Math.floor(agora) ^ Math.floor(agora / 4294967296);
