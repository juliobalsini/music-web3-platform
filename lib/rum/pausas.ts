// Registro das pausas que o ouvinte não pediu (#385), só no navegador: as últimas ficam no aparelho (o /diagnostico
// mostra) e cada uma vai ao servidor por beacon (só o log do Worker, sem banco nem dado pessoal).
import { lerPausa, type Pausa } from "./rules";

const CHAVE = "radioon:pausas";
const MAX = 10;
export type PausaLocal = Pausa & { em: string };

export function lerPausasLocais(): PausaLocal[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as PausaLocal[]).filter((p) => lerPausa({ tipo: "pausa", ...p }) && typeof p.em === "string") : [];
  } catch {
    return [];
  }
}

export function registrarPausa(motivo: Pausa["motivo"], ctx: string) {
  const p = lerPausa({ tipo: "pausa", motivo, ctx, vis: document.visibilityState === "hidden" ? "hidden" : "visible" });
  if (!p) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify([{ ...p, em: new Date().toISOString() }, ...lerPausasLocais()].slice(0, MAX)));
  } catch {
    /* sem armazenamento */
  }
  try {
    navigator.sendBeacon?.("/api/rum", new Blob([JSON.stringify({ tipo: "pausa", ...p })], { type: "application/json" }));
  } catch {
    /* sem beacon */
  }
}
