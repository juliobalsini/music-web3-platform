/** Operações puras sobre a fila do player (sem tocar nada). */
export type ComId = { id: string };

/** Move o item de `de` para `para`; índices fora da lista devolvem a mesma lista. */
export function moverItem<T>(lista: T[], de: number, para: number): T[] {
  if (de === para || de < 0 || para < 0 || de >= lista.length || para >= lista.length) return lista;
  const copia = lista.slice();
  const [item] = copia.splice(de, 1);
  copia.splice(para, 0, item!);
  return copia;
}

/** Remove a faixa da fila, exceto a que está tocando. */
export function removerDaLista<T extends ComId>(lista: T[], id: string, atualId: string | null): T[] {
  if (id === atualId) return lista;
  return lista.some((f) => f.id === id) ? lista.filter((f) => f.id !== id) : lista;
}

/** Próximas `n` faixas depois da atual na fila real (vazio se a atual não está na fila). */
export function proximasDaFila<T extends ComId>(fila: T[], atualId: string | null, n = 3): T[] {
  if (!atualId) return [];
  const i = fila.findIndex((f) => f.id === atualId);
  return i < 0 ? [] : fila.slice(i + 1, i + 1 + n);
}

/** "Anterior" igual nos três players e na tela de bloqueio: passados 3 s reinicia; senão a anterior da fila; no início, reinicia. */
export const LIMITE_REINICIAR_S = 3;
export function acaoAnterior<T extends ComId>(fila: T[], atualId: string | null, posicaoS: number): { tipo: "reiniciar" } | { tipo: "tocar"; faixa: T } {
  if (posicaoS > LIMITE_REINICIAR_S || !atualId) return { tipo: "reiniciar" };
  const i = fila.findIndex((f) => f.id === atualId);
  const anterior = i > 0 ? fila[i - 1] : undefined;
  return anterior && anterior.id !== atualId ? { tipo: "tocar", faixa: anterior } : { tipo: "reiniciar" };
}

/** Deslizar no mini player: direita = anterior, esquerda = próxima (só se passar do limiar e for mais horizontal). */
export const LIMIAR_DESLIZE_PX = 64;
export function acaoDoDeslize(dx: number, dy: number): "anterior" | "proxima" | null {
  if (Math.abs(dx) < LIMIAR_DESLIZE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx > 0 ? "anterior" : "proxima";
}
