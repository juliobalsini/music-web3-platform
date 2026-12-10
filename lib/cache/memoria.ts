/**
 * Cache em memória do isolate (#354). No Cloudflare o OpenNext roda sem `incrementalCache` (padrão "dummy"), então
 * `unstable_cache` não guarda nada e cada visita refazia as leituras. Um isolate atende muitas requisições seguidas:
 * guardar o resultado por `ttlMs` corta idas ao banco sem serviço novo. Só para dados públicos (sem cookies/sessão).
 * Requisições simultâneas com o cache vencido compartilham a mesma leitura. Erro não fica guardado.
 */
export type Memo<A extends unknown[], T> = ((...args: A) => Promise<T>) & {
  /** Esquece tudo (escrita no catálogo: a próxima leitura busca de novo). */
  invalidar: () => void;
};

type Entrada<T> = { valor: Promise<T>; vence: number };

export function memoEmMemoria<A extends unknown[], T>(
  ler: (...args: A) => Promise<T>,
  opcoes: { ttlMs: number; chave?: (...args: A) => string; maxEntradas?: number; agora?: () => number },
): Memo<A, T> {
  const entradas = new Map<string, Entrada<T>>();
  const agora = opcoes.agora ?? Date.now;
  const max = opcoes.maxEntradas ?? 200;
  const memo = ((...args: A) => {
    const k = opcoes.chave ? opcoes.chave(...args) : "";
    const t = agora();
    const e = entradas.get(k);
    if (e && e.vence > t) return e.valor;
    const valor = ler(...args);
    const nova: Entrada<T> = { valor, vence: t + opcoes.ttlMs };
    entradas.delete(k);
    entradas.set(k, nova);
    while (entradas.size > max) entradas.delete(entradas.keys().next().value as string);
    valor.catch(() => {
      if (entradas.get(k) === nova) entradas.delete(k);
    });
    return valor;
  }) as Memo<A, T>;
  memo.invalidar = () => entradas.clear();
  return memo;
}
