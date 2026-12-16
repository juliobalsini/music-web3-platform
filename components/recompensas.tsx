"use client";

import { CheckCircleIcon as Check, GiftIcon as Gift } from "@phosphor-icons/react";
import { useState, useSyncExternalStore } from "react";

import { PainelInferior } from "@/components/ds/interativos";

const CHAVE = "radioon:recompensas-visto";
const inscrever = (aviso: () => void) => {
  window.addEventListener("storage", aviso);
  window.addEventListener("radioon:recompensas", aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener("radioon:recompensas", aviso);
  };
};
const lerVisto = () => {
  try {
    return localStorage.getItem(CHAVE) === "1";
  } catch {
    return true;
  }
};

type Estado = "livre" | "enviando" | "dentro" | "erro";

/** Item "Recompensas" da gaveta (#404): selo "Novo" até a 1ª abertura; folha curta com "Quero participar". */
export function ItemRecompensas({ className }: { className: string }) {
  const visto = useSyncExternalStore(inscrever, lerVisto, () => true);
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<Estado>("livre");

  function abrir() {
    setAberto(true);
    try {
      localStorage.setItem(CHAVE, "1");
    } catch {
      /* sem armazenamento: o selo volta na próxima visita */
    }
    window.dispatchEvent(new Event("radioon:recompensas"));
    if (estado === "livre")
      fetch("/api/recompensas")
        .then((r) => (r.ok ? (r.json() as Promise<{ participando: boolean }>) : null))
        .then((j) => j?.participando && setEstado("dentro"))
        .catch(() => {});
  }

  async function participar() {
    setEstado("enviando");
    try {
      const r = await fetch("/api/recompensas", { method: "POST" });
      setEstado(r.ok ? "dentro" : "erro");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <>
      <button type="button" onClick={abrir} aria-haspopup="dialog" className={`${className} w-full`} data-testid="item-recompensas">
        <Gift className="size-5 text-brand" aria-hidden="true" />
        Recompensas
        {!visto && (
          <span data-testid="selo-novo" className="ml-auto rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-sobre-destaque">
            Novo
          </span>
        )}
      </button>
      <PainelInferior aberto={aberto} aoFechar={() => setAberto(false)} titulo="Recompensas">
        <div className="flex flex-col items-center gap-4 text-center">
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque">
            <Gift weight="fill" className="size-8" />
          </span>
          <p className="text-xl font-bold text-balance">Em breve: apoie os artistas que você descobriu</p>
          {estado === "dentro" ? (
            <p role="status" data-testid="recompensas-dentro" className="flex min-h-12 items-center gap-2 font-semibold text-brand">
              <Check weight="fill" className="size-6" aria-hidden="true" />
              Você está na lista
            </p>
          ) : (
            <button
              type="button"
              onClick={participar}
              disabled={estado === "enviando"}
              className="foco-claro flex min-h-12 w-full items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 px-6 font-bold text-sobre-destaque hover:brightness-105 disabled:opacity-70"
            >
              {estado === "enviando" ? "Enviando…" : "Quero participar"}
            </button>
          )}
          <p aria-live="polite" className="min-h-5 text-sm text-[var(--ds-texto-2)]">
            {estado === "erro" ? "Não deu agora. Tente de novo em instantes." : ""}
          </p>
        </div>
      </PainelInferior>
    </>
  );
}
