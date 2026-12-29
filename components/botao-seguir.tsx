"use client";

import { CheckIcon as Check, UserPlusIcon as UserPlus } from "@phosphor-icons/react";
import { useRef } from "react";
import { useFormStatus } from "react-dom";

import { alternarSeguir } from "@/app/seguindo/actions";
import { useAcaoPendente, useLoginContextual } from "@/components/login-contextual";

function Botao({ seguindo, compacto }: { seguindo: boolean; compacto: boolean }) {
  const { pending } = useFormStatus();
  // Durante o envio mostra já o estado seguinte (resposta imediata ao toque).
  const ativo = pending ? !seguindo : seguindo;
  const cor = ativo ? "bg-tinta/15 text-tinta hover:bg-tinta/20" : "bg-brand text-sobre-destaque hover:bg-brand-2";
  const icone = ativo ? <Check className={compacto ? "size-3.5" : "size-4"} aria-hidden="true" /> : <UserPlus className={compacto ? "size-3.5" : "size-4"} aria-hidden="true" />;
  const rotulo = ativo ? "Seguindo" : "Seguir";
  // Compacto (Vibes, #497): pílula de 28 px ao lado do nome; a área de toque continua 44 px de altura.
  if (compacto) {
    return (
      <button type="submit" disabled={pending} aria-pressed={ativo} data-testid="botao-seguir" className="foco-claro group inline-flex min-h-11 items-center rounded-full">
        <span className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${cor}`}>
          {icone}
          {rotulo}
        </span>
      </button>
    );
  }
  return (
    <button
      type="submit"
      disabled={pending}
      aria-pressed={ativo}
      data-testid="botao-seguir"
      className={`foco-claro inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors ${cor}`}
    >
      {icone}
      {rotulo}
    </button>
  );
}

/**
 * Seguir/Seguindo no perfil. Visitante: abre o painel de login, volta ao perfil e segue sozinho ao entrar
 * (ação pendente; o servidor também redireciona e decide).
 */
export function BotaoSeguir({ id, seguindo, compacto = false }: { id: string; seguindo: boolean; compacto?: boolean }) {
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
      <Botao seguindo={seguindo} compacto={compacto} />
    </form>
  );
}
