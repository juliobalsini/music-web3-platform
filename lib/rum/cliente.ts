// Coletor do RUM próprio (#354, fatia 5), só no navegador. Uma amostra por carregamento de página:
// TTFB e FCP (Navigation/Paint Timing), LCP (até a 1ª interação) e o tempo do toque no play até o som sair.
// Envia uma vez, ao esconder a aba, por sendBeacon. Visitas fora da amostragem não medem nem enviam nada.
import { AMOSTRAGEM, normalizarRota, type Metricas } from "./rules";

const m: Metricas = { ttfb: null, fcp: null, lcp: null, som: null };
let ativo = false;
let enviado = false;
let rota = "/";

function enviar(forcar = false) {
  if (!ativo || enviado || (!forcar && document.visibilityState !== "hidden")) return;
  enviado = true;
  try {
    navigator.sendBeacon?.("/api/rum", new Blob([JSON.stringify({ rota, ...m })], { type: "application/json" }));
  } catch {
    /* sem beacon: nada a fazer */
  }
}

function observar(tipo: string, aoVer: (e: PerformanceEntry) => void) {
  try {
    new PerformanceObserver((lista) => lista.getEntries().forEach(aoVer)).observe({ type: tipo, buffered: true });
  } catch {
    /* navegador sem esse tipo de entrada */
  }
}

/** Liga a medição desta visita (chamado uma vez pelo layout). */
export function iniciarRum(sorte = Math.random()) {
  if (ativo || typeof window === "undefined" || sorte >= AMOSTRAGEM) return;
  ativo = true;
  rota = normalizarRota(location.pathname);
  const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (nav && nav.responseStart > 0) m.ttfb = nav.responseStart;
  observar("paint", (e) => {
    if (e.name === "first-contentful-paint") m.fcp = e.startTime;
  });
  observar("largest-contentful-paint", (e) => {
    m.lcp = e.startTime;
  });
  document.addEventListener("visibilitychange", () => enviar());
  window.addEventListener("pagehide", () => enviar(true));
}

/** Player: ms do pedido de play até o som sair, só na 1ª faixa da visita. */
export function registrarSom(ms: number) {
  if (ativo && m.som === null && Number.isFinite(ms) && ms >= 0) m.som = ms;
}
