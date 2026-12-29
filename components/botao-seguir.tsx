"use client";

import { CheckIcon as Check, UserPlusIcon as UserPlus } from "@phosphor-icons/react";
import { useRef } from "react";
import { useFormStatus } from "react-dom";

import { alternarSeguir } from "@/app/seguindo/actions";
import { useAcaoPendente, useLoginContextual } from "@/components/login-contextual";

function Botao({ seguindo }: { seguindo: boolean }) {
  const { pending } = useFormStatus();
  // Durante o envio mostra já o estado seguinte (resposta imediata ao toque).
  const ativo = pending ? !seguindo : seguindo;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-pressed={ativo}
      data-testid="botao-seguir"
      className={`foco-claro inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors ${
        ativo ? "bg-tinta/15 text-tinta hover:bg-tinta/20" : "bg-brand text-sobre-destaque hover:bg-brand-2"
      }`}
    >
      {ativo ? <Check className="size-4" aria-hidden="true" /> : <UserPlus className="size-4" aria-hidden="true" />}
      {ativo ? "Seguindo" : "Seguir"}
    </button>
  );
}

/**
 * Seguir/Seguindo no perfil. Visitante: abre o painel de login, volta ao perfil e segue sozinho ao entrar
 * (ação pendente; o servidor também redireciona e decide).
 */
export function BotaoSeguir({ id, seguindo }: { id: string; seguindo: boolean }) {
  const { conta, pedirLogin } = useLoginContextual();
  const form = useRef<HTMLFormElement>(null);
  useAcaoPendente(`seguir:${id}`, () => {
    if (!seguindo) form.current?.requestSubmit();
  });
  return (
    <form
      ref={form}
      action={alternarSeguir}
      onSubmit={(e) => {
        if (conta !== false) return;
        e.preventDefault();
        pedirLogin("Entre para seguir perfis e ver as novidades deles.", `/perfil/${id}`, `seguir:${id}`);
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="seguir" value={seguindo ? "0" : "1"} />
      <Botao seguindo={seguindo} />
    </form>
  );
}
