/**
 * Tempo de cada ida ao Supabase (#354): sem dado pessoal, só o tipo de recurso e a duração.
 * Server Components em streaming não conseguem emitir o cabeçalho Server-Timing (DECISIONS 154),
 * então cada consulta vai para o log (`[tempo] consulta …`, Workers Logs). O proxy, que responde
 * antes do streaming, emite `Server-Timing: auth;dur=…` com o tempo da renovação da sessão.
 */

/** Rótulo seguro da consulta: tabela, função ou serviço. Sem query string, ids ou e-mail. */
export function rotuloConsulta(url: string): string {
  let caminho: string;
  try {
    caminho = new URL(url).pathname;
  } catch {
    return "outro";
  }
  const partes = caminho.split("/").filter(Boolean);
  const [servico, , recurso, nome] = partes;
  const seguro = (s: string | undefined) => (s && /^[a-z0-9_]{1,63}$/i.test(s) ? s : "?");
  if (servico === "rest") return recurso === "rpc" ? `rpc:${seguro(nome)}` : `rest:${seguro(recurso)}`;
  if (servico === "auth") return `auth:${seguro(recurso)}`;
  if (servico === "storage") return "storage";
  if (servico === "functions") return "functions";
  return "outro";
}

/** Linha do log: `[tempo] consulta rest:tracks GET 200 123ms`. */
export function linhaTempo(rotulo: string, metodo: string, status: number | "erro", ms: number): string {
  return `[tempo] consulta ${rotulo} ${metodo.toUpperCase()} ${status} ${Math.round(ms)}ms`;
}

type Fetch = typeof fetch;

/** `fetch` que mede cada ida ao Supabase e registra a linha (para `global.fetch` dos clientes). */
export function fetchMedido(
  registrar: (linha: string) => void = (l) => console.info(l),
  base: Fetch = (...a) => fetch(...a),
  agora: () => number = () => performance.now(),
): Fetch {
  return async (entrada, init) => {
    const url = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
    const metodo = init?.method ?? (entrada instanceof Request ? entrada.method : "GET");
    const inicio = agora();
    try {
      const resp = await base(entrada, init);
      registrar(linhaTempo(rotuloConsulta(url), metodo, resp.status, agora() - inicio));
      return resp;
    } catch (e) {
      registrar(linhaTempo(rotuloConsulta(url), metodo, "erro", agora() - inicio));
      throw e;
    }
  };
}

/** Valor do cabeçalho Server-Timing (ms com 1 casa; nome só com letras, números, _ e -). */
export function serverTiming(itens: { nome: string; ms: number; desc?: string }[]): string {
  return itens
    .filter((i) => /^[a-z0-9_-]+$/i.test(i.nome) && Number.isFinite(i.ms))
    .map((i) => {
      const desc = i.desc && /^[\w ]+$/.test(i.desc) ? `;desc="${i.desc}"` : "";
      return `${i.nome};dur=${Math.max(0, i.ms).toFixed(1)}${desc}`;
    })
    .join(", ");
}
