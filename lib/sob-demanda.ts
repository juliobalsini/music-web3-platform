
import { useEffect, useState } from "react";

/**
 * Módulo baixado só quando a pessoa pede (painéis que abrem ao tocar): sai do JS inicial da página (DECISIONS 215–216).
 * Import manual em vez de `next/dynamic`, sem Suspense, para a troca não depender de timers (relógio congelado nos E2E).
 * `carregar` serve de pré-carga no pointerdown/foco do botão; falha de rede libera nova tentativa no próximo toque.
 */
export function sobDemanda<M>(importar: () => Promise<M>) {
  let cache: M | null = null;
  let promessa: Promise<M> | null = null;
  const carregar = () =>
    (promessa ??= importar().then(
      (m) => (cache = m),
      (e: unknown) => {
        promessa = null;
        throw e;
      },
    ));
  /** O módulo, quando `ativo` e já baixado; `null` antes disso. */
  function useModulo(ativo: boolean): M | null {
    const [modulo, setModulo] = useState<M | null>(() => cache);
    useEffect(() => {
      if (!ativo || modulo) return;
      let vivo = true;
      carregar().then(
        (m) => vivo && setModulo(() => m),
        () => {},
      );
      return () => {
        vivo = false;
      };
    }, [ativo, modulo]);
    return modulo;
  }
  return { carregar: () => void carregar().catch(() => {}), useModulo };
}
