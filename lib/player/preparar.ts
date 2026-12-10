/** Fração da faixa a partir da qual a próxima é preparada (#354: play instantâneo). */
export const FRACAO_PREPARAR = 0.7;

/**
 * Próxima faixa a preparar quando a atual passa de 70%: a seguinte da fila (na rádio contínua, volta à primeira).
 * `null` antes dos 70%, sem duração conhecida, sem próxima ou se for a mesma faixa.
 */
export function proximaParaPreparar<T extends { id: string }>(fila: T[], atualId: string, atual: number, duracao: number, continuo: boolean): T | null {
  if (!(duracao > 0) || atual / duracao < FRACAO_PREPARAR) return null;
  const i = fila.findIndex((f) => f.id === atualId);
  if (i < 0) return null;
  const prox = fila[i + 1] ?? (continuo && fila.length > 1 ? fila[0] : undefined);
  return prox && prox.id !== atualId ? prox : null;
}
