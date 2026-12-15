"use client";

import { XIcon as X } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { removerDestaque } from "@/app/minha-radio/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { botao } from "@/components/ui";
import type { DestaqueDoDono } from "@/lib/stories/destaques-queries";

/**
 * Arquivo do dono (Sprint 2026-51, item 5): os destaques do perfil, cada um com "Remover". Os stories continuam no
 * Arquivo; o servidor só marca o destaque como removido (sem apagar nada).
 */
export function DestaquesDoDono({ destaques }: { destaques: DestaqueDoDono[] }) {
  const router = useRouter();
  const [removidos, setRemovidos] = useState<Set<string>>(new Set());
  const [alvo, setAlvo] = useState<DestaqueDoDono | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const visiveis = destaques.filter((d) => !removidos.has(d.id));

  function confirmar() {
    if (!alvo) return;
    const d = alvo;
    setErro(null);
    iniciar(async () => {
      const r = await removerDestaque(d.id);
      if (!r.ok) return setErro(r.erro);
      setRemovidos((s) => new Set(s).add(d.id));
      setAlvo(null);
      setAviso(`Destaque “${d.titulo}” removido do seu perfil.`);
      router.refresh();
    });
  }

  if (destaques.length === 0) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="destaques-do-dono">
      <h3 className="text-base font-bold">Seus destaques</h3>
      {visiveis.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {visiveis.map((d) => (
            <li key={d.id} className="flex min-h-11 items-center gap-1 rounded-full bg-[var(--ds-surface)] ps-4 pe-1">
              <span className="max-w-[14rem] truncate font-semibold">{d.titulo}</span>
              <button
                type="button"
                onClick={() => (setErro(null), setAviso(null), setAlvo(d))}
                aria-label={`Remover destaque ${d.titulo}`}
                className="foco-claro flex size-11 items-center justify-center rounded-full text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--ds-texto-2)]">Nenhum destaque no seu perfil.</p>
      )}
      <p role="status" className={aviso ? "text-sm text-[var(--ds-texto-2)]" : "sr-only"}>{aviso ?? ""}</p>
      <PainelInferior aberto={!!alvo} aoFechar={() => setAlvo(null)} titulo="Remover destaque">
        <div className="flex flex-col gap-4">
          <p className="text-pretty">
            “{alvo?.titulo}” sai do seu perfil. Os stories continuam em Arquivados, só para você.
          </p>
          {erro && <p role="alert" className="text-sm text-[var(--ds-erro)]">{erro}</p>}
          <button type="button" onClick={confirmar} disabled={pendente} className={`${botao} bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)] disabled:opacity-50`}>
            {pendente ? "Removendo…" : "Remover do perfil"}
          </button>
          <button type="button" onClick={() => setAlvo(null)} className={`${botao} bg-[var(--ds-surface)] text-[var(--ds-texto)]`}>
            Manter
          </button>
        </div>
      </PainelInferior>
    </div>
  );
}
