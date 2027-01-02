"use client";

import { useEffect } from "react";

import type { CartaoDados } from "@/lib/compartilhar/cartao-dados";
import type { AlvoOg } from "@/lib/compartilhar/og";
import { rasterizarCartao } from "@/lib/compartilhar/rasterizar";

async function postar(corpo: object, metodo = "POST") {
  const r = await fetch("/api/og", { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  return r.ok ? ((await r.json()) as Record<string, unknown>) : null;
}

/** Ciclo completo, silencioso: pergunta se o cartão está em dia, desenha, envia ao bucket e confirma. */
async function atualizarCartao(alvo: AlvoOg, id: string) {
  const r = await postar({ alvo, id });
  if (!r || r.atual || !r.dados) return;
  const jpeg = await rasterizarCartao(r.dados as CartaoDados);
  if (!jpeg) return;
  const assinada = await postar({ alvo, id, size: jpeg.size });
  if (typeof assinada?.url !== "string" || typeof assinada.chave !== "string") return;
  const envio = await fetch(assinada.url, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: jpeg });
  if (!envio.ok) return;
  await postar({ alvo, id, chave: assinada.chave }, "PUT");
}

/**
 * Só é montado para o dono (faixa publicada ou playlist pública): mantém a og:image do item em dia,
 * sem nada na tela. Roda uma vez, quando o navegador fica ocioso, para não competir com o play.
 */
export function CartaoOgDono({ alvo, id }: { alvo: AlvoOg; id: string }) {
  useEffect(() => {
    let feito = false;
    const rodar = () => {
      if (feito) return;
      feito = true;
      void atualizarCartao(alvo, id).catch(() => undefined);
    };
    const ocioso = window.requestIdleCallback?.(rodar, { timeout: 4000 });
    const t = ocioso === undefined ? window.setTimeout(rodar, 1500) : undefined;
    return () => {
      feito = true;
      if (ocioso !== undefined) window.cancelIdleCallback?.(ocioso);
      if (t !== undefined) window.clearTimeout(t);
    };
  }, [alvo, id]);
  return null;
}
