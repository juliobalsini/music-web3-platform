"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";

import { verificarCodigo, type CodigoState } from "@/app/login/actions";
import { LoginCodigo } from "@/components/login-codigo";
import type { LinkCodigo } from "@/lib/auth/codigo";

/**
 * Botão "Entrar agora" do e-mail (#254): confere o código sozinho, sem tela intermediária.
 * Tira código e e-mail da URL antes de tudo (histórico, favoritos, compartilhar). Certo → destino lembrado ou Home;
 * vencido/errado → etapa do código com o e-mail preenchido e "Reenviar" liberado.
 */
export function EntrarPorLink({ link }: { link: LinkCodigo }) {
  const [estado, verificar] = useActionState<CodigoState, FormData>(verificarCodigo, {});
  const [enviadoEm] = useState(() => Date.now());
  const feito = useRef(false);

  useEffect(() => {
    if (feito.current) return;
    feito.current = true;
    const url = new URL(window.location.href);
    for (const k of ["codigo", "email", "tipo"]) url.searchParams.delete(k);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    const f = new FormData();
    f.set("email", link.email);
    f.set("codigo", link.codigo);
    f.set("tipo", link.tipo);
    startTransition(() => verificar(f));
  }, [link, verificar]);

  useEffect(() => {
    if (estado.entrou) window.location.replace(estado.entrou);
  }, [estado.entrou]);

  if (estado.erro) {
    return <LoginCodigo inicial={{ etapa: "codigo", email: link.email, tipo: link.tipo, enviadoEm }} erroInicial={estado.erro} />;
  }
  return (
    <p role="status" className="text-center text-tinta/80">
      Entrando…
    </p>
  );
}
