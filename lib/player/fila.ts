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
