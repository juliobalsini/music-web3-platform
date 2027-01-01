import type { Conexao } from "@/lib/seguir/rules";

export type Conexoes = { itens: Conexao[]; total: number };

// Conexões em memória na sessão (#433): a 1ª busca sai no toque do botão (antes de a gaveta abrir) e serve às próximas
// aberturas, inclusive depois de navegar. Erro → linha vazia (o servidor já registrou o motivo no log do Worker).
let pedidoConexoes: Promise<Conexoes> | null = null;
const SEM_CONEXOES: Conexoes = { itens: [], total: 0 };
export function buscarConexoes(): Promise<Conexoes> {
  pedidoConexoes ??= fetch("/api/conexoes")
    .then((r) => {
      if (!r.ok) console.warn("[conexoes] resposta", r.status);
      return r.ok ? (r.json() as Promise<Conexoes>) : SEM_CONEXOES;
    })
    .catch((e: unknown) => {
      console.warn("[conexoes] falha de rede", e);
      pedidoConexoes = null; // tenta de novo na próxima abertura
      return SEM_CONEXOES;
    });
  return pedidoConexoes;
}
