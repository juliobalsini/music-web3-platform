"use client";

import { ShareNetworkIcon as Share2 } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

import { PainelCompartilharSobDemanda, precarregarCompartilhar } from "@/components/compartilhar-sob-demanda";
import type { CartaoDados } from "@/lib/compartilhar/cartao-dados";

/**
 * Botão Compartilhar das telas de consumo (faixa, álbum, Player On): abre o painel de link com prévia (#308).
 * `escuro` = sobre fundo escuro (Player On); senão segue os tokens do tema. `discreto` = só o ícone, sem fundo
 * (a área de toque continua 44 px), para não competir com a foto do perfil no topo (#436).
 */
export function BotaoCompartilhar({
  caminho,
  texto,
  cartao,
  arquivo,
  rotulo = "Compartilhar",
  escuro = false,
  discreto = false,
  icone = "size-5",
}: {
  caminho: string;
  texto: string;
  cartao?: CartaoDados;
  arquivo?: string;
  rotulo?: string;
  escuro?: boolean;
  discreto?: boolean;
  /** Classe de tamanho do ícone (padrão 20 px). */
  icone?: string;
}) {
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);
  const cor = discreto
    ? escuro
      ? "foco-claro text-white/80 hover:text-white"
      : "text-tinta/70 hover:text-tinta"
    : escuro
      ? "foco-claro bg-white/15 text-white hover:bg-white/25"
      : "bg-tinta/10 hover:bg-tinta/15";
  return (
    <>
      <button
        type="button"
        data-testid="botao-compartilhar"
        onClick={() => setAberto(true)}
        onPointerDown={precarregarCompartilhar}
        onFocus={precarregarCompartilhar}
        aria-label={rotulo}
        className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${cor}`}
      >
        <Share2 className={icone} aria-hidden="true" />
      </button>
      {aberto && (
        <PainelCompartilharSobDemanda className="tema-escuro text-white" caminho={caminho} texto={texto} cartao={cartao} arquivo={arquivo} onFechar={() => setAberto(false)} />
      )}
    </>
  );
}
