// Uma camada de áudio (#404): o player principal e as prévias (trecho do story, gaveta de músicas, cartões) nunca
// tocam juntos. Prévia que começa pausa a principal e, ao ser liberada (fechar o story/a gaveta), devolve a
// principal se ela estava tocando. Entre abas (BroadcastChannel): ao tocar numa aba, as outras pausam.

/** O mínimo de um <audio> que a camada usa (permite testar no Node com EventTarget). */
export type ElementoAudio = EventTarget & { paused: boolean; pause(): void };

type Principal = {
  el: ElementoAudio;
  /** Pausa pedida pelo app (não conta como pausa inesperada nos registros do player). */
  pausar: () => void;
  retomar: () => void;
};

type Mensagem = { tipo: "tocando"; aba: string };

type Canal = { postMessage(m: Mensagem): void; onmessage: ((e: { data: unknown }) => void) | null; close(): void };

export type Camada = {
  registrarPrincipal(p: Principal): () => void;
  /** Avisar que a principal começou a tocar (pausa prévias e as outras abas). */
  principalTocou(): void;
  /** Registra uma prévia; a função devolvida a libera (pausa, impede tocar de novo e devolve a principal). */
  registrarPrevia(el: ElementoAudio): () => void;
};

export function criarCamada(criarCanal: () => Canal | null = canalDoNavegador): Camada {
  const aba = Math.random().toString(36).slice(2);
  let principal: Principal | null = null;
  const previas = new Set<ElementoAudio>();
  /** A principal foi pausada por uma prévia e volta quando a última prévia for liberada. */
  let devolver = false;
  let canal: Canal | null = null;

  function abrirCanal() {
    if (canal) return canal;
    canal = criarCanal();
    if (canal) {
      canal.onmessage = (e) => {
        const m = e.data as Partial<Mensagem> | null;
        if (m?.tipo !== "tocando" || m.aba === aba) return;
        // Outra aba começou a tocar: aqui tudo para e nada é devolvido.
        devolver = false;
        for (const p of previas) if (!p.paused) p.pause();
        if (principal && !principal.el.paused) principal.pausar();
      };
    }
    return canal;
  }

  function avisarAbas() {
    abrirCanal()?.postMessage({ tipo: "tocando", aba });
  }

  function previaTocou(el: ElementoAudio) {
    for (const p of previas) if (p !== el && !p.paused) p.pause();
    if (principal && !principal.el.paused) {
      devolver = true;
      principal.pausar();
    }
    avisarAbas();
  }

  return {
    registrarPrincipal(p) {
      principal = p;
      abrirCanal();
      return () => {
        if (principal === p) principal = null;
      };
    },
    principalTocou() {
      devolver = false;
      for (const p of previas) if (!p.paused) p.pause();
      avisarAbas();
    },
    registrarPrevia(el) {
      let liberada = false;
      const aoTocar = () => {
        // Prévia já liberada (componente desmontado com uma URL ainda chegando): não toca solta pelo app.
        if (liberada) el.pause();
        else previaTocou(el);
      };
      el.addEventListener("play", aoTocar);
      previas.add(el);
      return () => {
        if (liberada) return;
        liberada = true;
        previas.delete(el);
        if (!el.paused) el.pause();
        const outraTocando = [...previas].some((p) => !p.paused);
        if (devolver && !outraTocando) {
          devolver = false;
          if (principal?.el.paused) principal.retomar();
        }
      };
    },
  };
}

function canalDoNavegador(): Canal | null {
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    return new BroadcastChannel("radioon-audio") as unknown as Canal;
  } catch {
    return null;
  }
}

/** Camada única do app (cliente). */
export const camadaAudio: Camada = criarCamada();
