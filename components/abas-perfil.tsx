"use client";

import { useEffect, useState, type ReactNode } from "react";

import { Abas } from "@/components/ds/interativos";
import { CHAVE_ABA, lerAba, ROTULO_ABA, type AbaPerfil } from "@/lib/perfil/abas";

/**
 * Seletor de identidades do perfil (#231): os painéis vêm prontos do servidor; a aba fica em `?aba=`.
 * `lembrar` (próprio perfil): sem `?aba=` na URL, abre na última aba usada neste aparelho.
 */
export function AbasPerfil({
  abas,
  inicial,
  paineis,
  lembrar = false,
  pedida = false,
}: {
  abas: readonly AbaPerfil[];
  inicial: AbaPerfil;
  paineis: Partial<Record<AbaPerfil, ReactNode>>;
  lembrar?: boolean;
  /** A URL já trouxe `?aba=` (vale mais que a lembrada). */
  pedida?: boolean;
}) {
  const [aba, setAba] = useState<AbaPerfil>(inicial);

  useEffect(() => {
    if (!lembrar || pedida) return;
    let salva: AbaPerfil | null = null;
    try {
      salva = lerAba(localStorage.getItem(CHAVE_ABA), abas);
    } catch {
      /* sem armazenamento */
    }
    // Sincroniza com o aparelho depois de hidratar (o servidor não lê o localStorage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (salva && salva !== inicial) setAba(salva);
  }, [lembrar, pedida, abas, inicial]);

  function mudar(v: AbaPerfil) {
    setAba(v);
    const url = new URL(window.location.href);
    url.searchParams.set("aba", v);
    window.history.replaceState(null, "", url);
    if (!lembrar) return;
    try {
      localStorage.setItem(CHAVE_ABA, v);
    } catch {
      /* sem armazenamento: vale a URL */
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {abas.length > 1 && <Abas rotulo="Identidades do perfil" valor={aba} aoMudar={mudar} opcoes={abas.map((id) => ({ id, rotulo: ROTULO_ABA[id] }))} />}
      {abas.map((id) => (
        <div key={id} hidden={aba !== id} data-testid={`painel-${id}`} className="flex flex-col gap-6">
          {paineis[id]}
        </div>
      ))}
    </div>
  );
}
