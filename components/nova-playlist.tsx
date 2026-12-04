"use client";

import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { criarRascunho } from "@/app/playlist/actions";
import { botao } from "@/components/ui";

/**
 * A chave nasce com a tela: tocar duas vezes (ou recarregar o envio) nunca cria duas playlists.
 * A navegação é do cliente (não `redirect` da action): no Worker o redirect de action renderizava
 * a página do editor dentro da resposta da action e dava 404 (#306).
 */
export function NovaPlaylist() {
  const [chave] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();

  function criar() {
    setErro(null);
    start(async () => {
      try {
        const r = await criarRascunho(chave);
        if (r.ok) router.push(`/playlist/${r.id}`);
        else setErro(r.erro);
      } catch {
        setErro("Não foi possível criar agora. Tente de novo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={criar} disabled={pending} className={`${botao} disabled:opacity-60`} data-testid="criar-rascunho">
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
        {pending ? "Criando…" : "Criar playlist"}
      </button>
      {erro && (
        <p role="alert" className="text-sm text-red-600">
          {erro}
        </p>
      )}
    </div>
  );
}
