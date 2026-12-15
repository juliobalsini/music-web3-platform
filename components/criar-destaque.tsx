"use client";

import { SparkleIcon as Sparkles } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { destacarStories } from "@/app/minha-radio/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { botao, campo } from "@/components/ui";
import { MAX_TITULO_DESTAQUE } from "@/lib/stories/destaques";

export type StoryArquivado = { id: string; rotulo: string; data: string };

/**
 * Arquivo do dono (#271, item 3): escolhe stories arquivados e dá um nome ao destaque (nome já usado = mesmo destaque).
 * O servidor confere a autoria de cada story antes de gravar.
 */
export function CriarDestaque({ stories, titulos }: { stories: StoryArquivado[]; titulos: string[] }) {
  const router = useRouter();
  const lista = useId();
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [escolhidos, setEscolhidos] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function alternar(id: string) {
    setEscolhidos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await destacarStories(nome, [...escolhidos]);
      if (!r.ok) return setErro(r.erro);
      setAberto(false);
      setEscolhidos(new Set());
      setAviso(`Destaque “${nome.trim()}” salvo no seu perfil.`);
      setNome("");
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => (setAviso(null), setAberto(true))} className={`${botao} self-start bg-[var(--ds-surface)] text-[var(--ds-texto)]`}>
        <Sparkles className="size-5 text-[var(--ds-destaque)]" aria-hidden="true" /> Novo destaque
      </button>
      <p role="status" className={aviso ? "text-sm text-[var(--ds-texto-2)]" : "sr-only"}>{aviso ?? ""}</p>
      <PainelInferior aberto={aberto} aoFechar={() => setAberto(false)} titulo="Novo destaque">
        <form onSubmit={salvar} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Nome do destaque
            <input
              name="titulo"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={MAX_TITULO_DESTAQUE}
              required
              list={titulos.length > 0 ? lista : undefined}
              autoComplete="off"
              placeholder="Ex.: Bastidores…"
              className={campo}
            />
          </label>
          {titulos.length > 0 && (
            <datalist id={lista}>
              {titulos.map((t) => <option key={t} value={t} />)}
            </datalist>
          )}
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-semibold">Stories</legend>
            <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto overscroll-contain">
              {stories.map((s) => (
                <li key={s.id}>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-[var(--ds-surface)]">
                    <input type="checkbox" checked={escolhidos.has(s.id)} onChange={() => alternar(s.id)} className="size-5 shrink-0 accent-[var(--ds-destaque)]" />
                    <span className="min-w-0 flex-1 truncate">{s.rotulo}</span>
                    <span className="shrink-0 text-sm text-[var(--ds-texto-2)] tabular-nums">{s.data}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          {erro && <p role="alert" className="text-sm text-[var(--ds-erro)]">{erro}</p>}
          <button type="submit" disabled={pendente} className={`${botao} bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)] disabled:opacity-50`}>
            {pendente ? "Salvando…" : "Destacar no perfil"}
          </button>
        </form>
      </PainelInferior>
    </>
  );
}
