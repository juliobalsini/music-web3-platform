"use client";

import { XIcon as X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { SelosPapel } from "@/components/selos-papel";
import { novaConquista, ROTULO_PAPEL, type Papel } from "@/lib/identidade/papeis";

const DURACAO_MS = 7000;

function lerVistos(chave: string): string[] | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(chave) ?? "null");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
}

/**
 * Celebração da conquista (#398): "Agora você é Playlister/Artista" com o selo, uma vez só por aparelho. Os papéis vêm
 * derivados do servidor (playlist pública, faixa publicada); o aparelho só lembra quais já viu (localStorage, por conta).
 * Some sozinho em 7 s ou no X. Vai para o <body>: o topo sticky com desfoque prenderia o `fixed`.
 */
export function AvisoConquista({ id, papeis }: { id?: string; papeis?: readonly Papel[] }) {
  const [papel, setPapel] = useState<Papel | null>(null);
  const atuais = papeis?.join(",") ?? "";

  useEffect(() => {
    if (!id || !atuais) return;
    const lista = atuais.split(",") as Papel[];
    const chave = `radioon:papeis:${id}`;
    const vistos = lerVistos(chave);
    try {
      localStorage.setItem(chave, JSON.stringify([...new Set([...(vistos ?? []), ...lista])]));
    } catch {
      // Sem armazenamento (modo privado): sem aviso, para não repetir a cada tela.
      return;
    }
    const nova = novaConquista(vistos, lista);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depende do localStorage (só existe após montar).
    if (nova) setPapel(nova);
  }, [id, atuais]);

  useEffect(() => {
    if (!papel) return;
    const t = setTimeout(() => setPapel(null), DURACAO_MS);
    return () => clearTimeout(t);
  }, [papel]);

  if (!papel) return null;
  return createPortal(
    <div
      role="status"
      data-testid="aviso-conquista"
      className="fixed inset-x-3 top-[calc(3.75rem+env(safe-area-inset-top))] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-[var(--ds-raio)] border border-[var(--ds-borda)] ds-entrar bg-[var(--ds-bg)] py-2 pl-4 pr-1 text-[var(--ds-texto)] shadow-lg"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold text-balance">Agora você é {ROTULO_PAPEL[papel]}</p>
        <SelosPapel papeis={[papel]} />
      </div>
      <button
        type="button"
        onClick={() => setPapel(null)}
        aria-label="Fechar aviso"
        className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--ds-surface)]"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>,
    document.body,
  );
}
