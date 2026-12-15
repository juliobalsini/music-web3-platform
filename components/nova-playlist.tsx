"use client";

import { SpinnerGapIcon as Loader2, PlusIcon as Plus } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { criarRascunho } from "@/app/playlist/actions";
import { botao } from "@/components/ui";

/**
 * Criar › Playlist abre direto o editor (#385): ao montar, cria (ou reaproveita o rascunho vazio) e troca a URL pelo
 * editor (`replace`: o voltar não cai nesta tela). A chave nasce com a tela: montar duas vezes (Strict Mode) ou
 * recarregar nunca cria duas playlists. A navegação é do cliente (não `redirect` da action): no Worker o redirect de
 * action renderizava a página do editor dentro da resposta da action e dava 404 (#306). O botão só aparece se falhar.
 */
export function NovaPlaylist() {
  const [chave] = useState(() => crypto.randomUUID());
  const [pending, start] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();
  const pediu = useRef(false);

  function criar() {
    setErro(null);
    start(async () => {
      try {
        const r = await criarRascunho(chave);
        if (r.ok) router.replace(`/playlist/${r.id}`);
        else setErro(r.erro);
      } catch {
        setErro("Não foi possível criar agora. Tente de novo.");
      }
    });
  }

  useEffect(() => {
    if (pediu.current) return;
    pediu.current = true;
    criar();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uma vez, ao abrir
  }, []);

  if (!erro)
    return (
      <p role="status" data-testid="abrindo-editor" className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-[var(--ds-texto-2)]">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Abrindo o editor…
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      <p role="alert" className="text-sm text-[var(--ds-erro)]">
        {erro}
      </p>
      <button type="button" onClick={criar} disabled={pending} className={`${botao} disabled:opacity-60`} data-testid="criar-rascunho">
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
        {pending ? "Criando…" : "Tentar de novo"}
      </button>
    </div>
  );
}
