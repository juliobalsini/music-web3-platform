"use client";

import { useEffect, useState } from "react";

/** Relógio para contagens ao vivo: `Date.now()` atualizado a cada `ms` (só enquanto `ligado`). */
export function useAgora(ms = 1000, ligado = true): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!ligado) return;
    const t = setInterval(() => setAgora(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms, ligado]);
  return agora;
}
