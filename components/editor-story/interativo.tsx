"use client";

import { CheckIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

import { DesenhoInterativo } from "@/components/figurinhas/interativas";
import {
  dataLocalParaIso,
  interativoNovo,
  isoParaDataLocal,
  MAX_CONTAGEM_MS,
  MAX_OPCAO,
  MAX_PERGUNTA,
  MAX_TITULO_CONTAGEM,
  type Interativo,
  type TipoInterativo,
} from "@/lib/stories/interativos";

const campo =
  "min-h-11 w-full rounded-xl bg-white/10 px-4 py-2 text-base text-white placeholder:text-white/60 focus:bg-white/15 focus:outline-2 focus:outline-white/60 [color-scheme:dark]";
const rotulo = "flex flex-col gap-1.5 text-sm font-semibold text-white/80";

/**
 * Formulário da enquete ou da contagem (#387), sobre o palco. A figurinha aparece no topo como vai ficar e muda enquanto a
 * pessoa digita. "Pronto" coloca no story (ou atualiza a que já está, mantendo posição e cor).
 */
export function PainelInterativo({
  tipo,
  atual,
  agora,
  concluir,
  fechar,
}: {
  tipo: TipoInterativo;
  atual: Interativo | null;
  agora: number;
  concluir: (i: Interativo) => void;
  fechar: () => void;
}) {
  const mesmo = atual?.tipo === tipo ? atual : null;
  const [pergunta, setPergunta] = useState(mesmo?.tipo === "enquete" ? mesmo.pergunta : "");
  const [opcoes, setOpcoes] = useState<[string, string]>(mesmo?.tipo === "enquete" ? mesmo.opcoes : ["Sim", "Não"]);
  const [titulo, setTitulo] = useState(mesmo?.tipo === "contagem" ? mesmo.titulo : "");
  const [data, setData] = useState(mesmo?.tipo === "contagem" ? isoParaDataLocal(mesmo.alvo) : isoParaDataLocal(new Date(agora + 7 * 86400_000).toISOString()));
  const [erro, setErro] = useState<string | null>(null);
  const primeiro = useRef<HTMLInputElement>(null);
  useEffect(() => primeiro.current?.focus({ preventScroll: true }), []);

  const alvo = dataLocalParaIso(data);
  const dados: Parameters<typeof interativoNovo>[0] =
    tipo === "enquete" ? { tipo, pergunta: pergunta.trim(), opcoes: [opcoes[0].trim(), opcoes[1].trim()] } : { tipo, titulo: titulo.trim(), alvo: alvo ?? new Date(agora).toISOString() };
  const previa: Interativo = mesmo ? ({ ...mesmo, ...dados } as Interativo) : interativoNovo(dados);

  function pronto(e: React.FormEvent) {
    e.preventDefault();
    if (dados.tipo === "enquete" && dados.opcoes.some((o) => !o)) return setErro("Escreva as 2 opções.");
    if (dados.tipo === "contagem") {
      if (!dados.titulo) return setErro("Dê um nome ao lançamento.");
      const t = alvo ? Date.parse(alvo) : NaN;
      if (!Number.isFinite(t) || t <= Date.now()) return setErro("Escolha uma data no futuro.");
      if (t > Date.now() + MAX_CONTAGEM_MS) return setErro("Escolha uma data em até 1 ano.");
    }
    concluir(previa);
  }

  const titulo_ = tipo === "enquete" ? "Enquete" : "Contagem regressiva";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="painel-interativo"
      className="absolute inset-0 z-10 flex flex-col bg-night-900/90 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape") fechar();
      }}
    >
      <form onSubmit={pronto} className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
          <button type="button" onClick={fechar} aria-label="Cancelar" className="foco-claro grid size-11 place-items-center rounded-full hover:bg-white/10">
            <XIcon size={24} weight="bold" aria-hidden="true" />
          </button>
          <h2 id="painel-interativo" className="text-base font-semibold">
            {titulo_}
          </h2>
          <button type="submit" className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-night-900 hover:bg-white/85">
            <CheckIcon size={18} weight="bold" aria-hidden="true" />
            Pronto
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
          <div aria-hidden="true" className="mx-auto w-[min(78%,18rem)] py-2 [filter:drop-shadow(0_10px_24px_rgb(0_0_0/0.45))]" data-testid="previa-interativo">
            <DesenhoInterativo i={previa} agora={agora} style={{ width: "100%", height: "auto", display: "block" }} />
          </div>
          {tipo === "enquete" ? (
            <>
              <label className={rotulo}>
                Pergunta
                <input ref={primeiro} value={pergunta} onChange={(e) => setPergunta(e.target.value.slice(0, MAX_PERGUNTA))} placeholder="Pergunte algo…" name="pergunta" maxLength={MAX_PERGUNTA} autoComplete="off" className={campo} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                {([0, 1] as const).map((n) => (
                  <label key={n} className={rotulo}>
                    {`Opção ${n + 1}`}
                    <input
                      value={opcoes[n]}
                      onChange={(e) => {
                        setErro(null);
                        const v = e.target.value.slice(0, MAX_OPCAO);
                        setOpcoes((o) => (n === 0 ? [v, o[1]] : [o[0], v]));
                      }}
                      name={`opcao-${n + 1}`}
                      maxLength={MAX_OPCAO}
                      required
                      autoComplete="off"
                      className={campo}
                    />
                  </label>
                ))}
              </div>
            </>
          ) : (
            <>
              <label className={rotulo}>
                Nome do lançamento
                <input
                  ref={primeiro}
                  value={titulo}
                  onChange={(e) => {
                    setErro(null);
                    setTitulo(e.target.value.slice(0, MAX_TITULO_CONTAGEM));
                  }}
                  placeholder="Novo single…"
                  name="lancamento"
                  maxLength={MAX_TITULO_CONTAGEM}
                  required
                  autoComplete="off"
                  className={campo}
                />
              </label>
              <label className={rotulo}>
                Data e hora
                <input
                  type="datetime-local"
                  name="data"
                  value={data}
                  min={isoParaDataLocal(new Date(agora).toISOString())}
                  max={isoParaDataLocal(new Date(agora + MAX_CONTAGEM_MS - 86400_000).toISOString())}
                  onChange={(e) => {
                    setErro(null);
                    setData(e.target.value);
                  }}
                  required
                  className={`${campo} tabular-nums`}
                />
              </label>
            </>
          )}
          {erro && (
            <p role="alert" className="text-sm font-semibold text-[var(--ds-erro)]">
              {erro}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
