"use client";

import {
  ArrowCounterClockwiseIcon as Desfazer,
  CheckIcon as Check,
  DotsSixVerticalIcon as Alca,
  MagnifyingGlassIcon as Lupa,
  PlusIcon as Plus,
  XIcon as Fechar,
} from "@phosphor-icons/react";
import { useMemo, useRef, useState, type PointerEvent as PEvent, type RefObject } from "react";
import { flushSync } from "react-dom";

import { Capa } from "@/components/capa";
import { CapaPlaylist } from "@/components/capa-playlist";
import { botao } from "@/components/ui";
import { MIN_FAIXAS_PUBLICAR, reordenar } from "@/lib/playlists/rules";
import type { FaixaListada } from "@/lib/radio/rules";

export type TrilhoSugestao = { id: string; titulo: string; faixas: FaixaListada[] };

const ALTURA_LINHA = 64;
const LIMIAR_DESLIZE = 96;

/** Busca local por título ou artista (o protótipo não consulta o servidor). */
function buscar(catalogo: readonly FaixaListada[], termo: string): FaixaListada[] {
  const t = termo.trim().toLocaleLowerCase("pt-BR");
  if (t.length < 2) return [];
  return catalogo.filter((f) => `${f.title} ${f.artistName}`.toLocaleLowerCase("pt-BR").includes(t)).slice(0, 6);
}

/** A capa "voa" da sugestão até a linha nova (≤ 300 ms); com reduzir movimento, nada voa. */
function voar(origem: Element | null, destino: Element | null) {
  if (!origem || !destino || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = origem.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const topoB = Math.max(b.top, 8);
  const clone = origem.cloneNode(true) as HTMLElement;
  Object.assign(clone.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: "0", zIndex: "60", pointerEvents: "none", borderRadius: "8px", overflow: "hidden" });
  clone.setAttribute("aria-hidden", "true");
  document.body.appendChild(clone);
  (destino as HTMLElement).style.opacity = "0";
  const dx = b.left - a.left;
  const dy = topoB - a.top;
  const s = b.width / a.width;
  const anim = clone.animate(
    [
      { transform: "translate(0,0) scale(1)", boxShadow: "0 12px 24px -8px rgba(0,0,0,.6)" },
      { transform: `translate(${dx}px,${dy}px) scale(${s})`, boxShadow: "0 2px 6px -2px rgba(0,0,0,.4)" },
    ],
    { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
  anim.onfinish = anim.oncancel = () => {
    clone.remove();
    (destino as HTMLElement).style.opacity = "";
  };
}

/**
 * Editor de playlist v2 (#442, checkpoint de design): página única, sem gaveta. Capa (mosaico automático) e título
 * no lugar → Faixas (arrastar pela alça para reordenar, deslizar para a esquerda para remover, com desfazer) → busca
 * inline → trilhos de sugestões com "+" em cada capa. Rodapé: "Faltam N" até o mínimo; depois, Publicar.
 * Nesta fatia o estado é só local (protótipo); a gravação entra depois do "aprovado".
 */
export function EditorPlaylistV2({ inicial, catalogo, trilhos }: { inicial: FaixaListada[]; catalogo: FaixaListada[]; trilhos: TrilhoSugestao[] }) {
  const [faixas, setFaixas] = useState(inicial);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [termo, setTermo] = useState("");
  const [removida, setRemovida] = useState<{ faixa: FaixaListada; pos: number } | null>(null);
  const linhas = useRef(new Map<string, HTMLElement>());
  const ids = useMemo(() => new Set(faixas.map((f) => f.id)), [faixas]);
  const resultados = useMemo(() => buscar(catalogo, termo), [catalogo, termo]);
  const faltam = Math.max(0, MIN_FAIXAS_PUBLICAR - faixas.length);

  function adicionar(f: FaixaListada, origem: Element | null) {
    if (ids.has(f.id)) return;
    flushSync(() => setFaixas((l) => [...l, f]));
    voar(origem, linhas.current.get(f.id)?.querySelector("[data-capa]") ?? null);
  }

  function remover(f: FaixaListada) {
    const pos = faixas.findIndex((x) => x.id === f.id);
    setFaixas((l) => l.filter((x) => x.id !== f.id));
    setRemovida({ faixa: f, pos });
  }

  function desfazer() {
    if (!removida) return;
    setFaixas((l) => [...l.slice(0, removida.pos), removida.faixa, ...l.slice(removida.pos)]);
    setRemovida(null);
  }

  return (
    <div className="flex flex-col gap-8 pb-4" data-testid="editor-v2">
      <header className="flex flex-col items-center gap-4 text-center">
        <CapaPlaylist titulo={titulo || "Nova playlist"} faixas={faixas} className="aspect-square w-44 shadow-[0_16px_32px_-16px_rgba(0,0,0,0.7)]" />
        <div className="flex w-full flex-col gap-1">
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={200}
            autoComplete="off"
            placeholder="Nome da playlist"
            aria-label="Título da playlist"
            className="w-full rounded-md bg-transparent px-1 text-center text-2xl font-bold tracking-tight text-[var(--ds-texto)] outline-none placeholder:text-[var(--ds-texto-2)] focus-visible:bg-[var(--ds-surface)] focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
          />
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={500}
            autoComplete="off"
            placeholder="Adicione uma descrição"
            aria-label="Descrição da playlist"
            className="min-h-11 w-full rounded-md bg-transparent px-1 text-center text-sm text-[var(--ds-texto-2)] outline-none placeholder:text-[var(--ds-texto-2)] focus-visible:bg-[var(--ds-surface)] focus-visible:ring-2 focus-visible:ring-[var(--ds-destaque)]"
          />
          <p role="status" className="text-xs text-[var(--ds-texto-2)]">Rascunho privado · salvo</p>
        </div>
      </header>

      <section aria-labelledby="v2-faixas" className="flex flex-col gap-2">
        <h2 id="v2-faixas" className="flex items-baseline gap-2 text-lg font-bold">
          Faixas <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">{faixas.length}</span>
        </h2>
        {faixas.length === 0 ? (
          <p className="py-2 text-sm text-pretty text-[var(--ds-texto-2)]">Busque abaixo ou toque em + numa capa.</p>
        ) : (
          <ListaArrastavel faixas={faixas} setFaixas={setFaixas} remover={remover} linhas={linhas} />
        )}
      </section>

      <section aria-label="Buscar música para adicionar" className="flex flex-col gap-2">
        <label className="flex min-h-12 items-center gap-2 rounded-lg bg-[var(--ds-surface)] px-3 focus-within:ring-2 focus-within:ring-[var(--ds-destaque)]">
          <Lupa aria-hidden="true" className="size-5 shrink-0 text-[var(--ds-texto-2)]" />
          <span className="sr-only">Buscar música para adicionar</span>
          <input
            type="search"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            autoComplete="off"
            placeholder="Buscar música para adicionar"
            className="min-w-0 flex-1 bg-transparent py-3 text-[var(--ds-texto)] outline-none placeholder:text-[var(--ds-texto-2)]"
            data-testid="busca-inline"
          />
        </label>
        {resultados.length > 0 && (
          <ul className="flex flex-col" data-testid="resultados-busca">
            {resultados.map((f) => {
              const tem = ids.has(f.id);
              return (
                <li key={f.id} className="flex min-h-16 items-center gap-3">
                  <span data-origem><Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-12" /></span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{f.title}</span>
                    <span className="truncate text-sm text-[var(--ds-texto-2)]">{f.artistName}</span>
                  </span>
                  <BotaoMais tem={tem} titulo={f.title} aoTocar={(e) => adicionar(f, e.currentTarget.closest("li")?.querySelector("[data-origem]") ?? null)} />
                </li>
              );
            })}
          </ul>
        )}
        {termo.trim().length >= 2 && resultados.length === 0 && <p className="text-sm text-[var(--ds-texto-2)]">Nada com “{termo.trim()}”.</p>}
      </section>

      {trilhos.map((t) => (
        <section key={t.id} aria-labelledby={`v2-trilho-${t.id}`} className="flex flex-col gap-2">
          <h2 id={`v2-trilho-${t.id}`} className="text-lg font-bold">{t.titulo}</h2>
          <ul className="-mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-1 [scrollbar-width:none]" data-testid={`trilho-${t.id}`}>
            {t.faixas.map((f) => {
              const tem = ids.has(f.id);
              return (
                <li key={f.id} className="flex w-28 shrink-0 snap-start flex-col gap-1.5">
                  <div className="relative">
                    <span data-origem className="block"><Capa id={f.id} title={f.title} hasCover={f.hasCover} className={`size-28 transition-opacity duration-[var(--ds-mov)] ${tem ? "opacity-45" : ""}`} /></span>
                    <span className="absolute right-1 bottom-1">
                      <BotaoMais tem={tem} titulo={f.title} sobreCapa aoTocar={(e) => adicionar(f, e.currentTarget.closest("li")?.querySelector("[data-origem]") ?? null)} />
                    </span>
                  </div>
                  <span className="truncate text-sm font-medium">{f.title}</span>
                  <span className="-mt-1.5 truncate text-xs text-[var(--ds-texto-2)]">{f.artistName}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Rodapé fixo: sem caixa enquanto falta; Publicar aparece ao atingir o mínimo. */}
      <div className="sticky bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))] z-20 -mx-6 flex min-h-16 flex-col justify-center gap-1 bg-gradient-to-t from-[var(--ds-bg)] from-60% to-transparent px-6 pt-4 pb-3" data-testid="rodape-v2">
        {removida && (
          <div role="status" className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate text-[var(--ds-texto-2)]">“{removida.faixa.title}” saiu</span>
            <button type="button" onClick={desfazer} className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-semibold text-[var(--ds-destaque)] hover:bg-[var(--ds-surface)]" data-testid="desfazer-v2">
              <Desfazer aria-hidden="true" className="size-4" /> Desfazer
            </button>
          </div>
        )}
        {faltam > 0 ? (
          <p className="text-center text-sm tabular-nums text-[var(--ds-texto-2)]" data-testid="faltam">
            {faltam === 1 ? "Falta 1 faixa para publicar" : `Faltam ${faltam} faixas para publicar`}
          </p>
        ) : (
          <button type="button" className={`${botao} ds-entrar w-full`} data-testid="publicar-v2">Publicar</button>
        )}
      </div>
    </div>
  );
}

function BotaoMais({ tem, titulo, sobreCapa = false, aoTocar }: { tem: boolean; titulo: string; sobreCapa?: boolean; aoTocar: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      disabled={tem}
      onClick={aoTocar}
      aria-label={tem ? `${titulo} já está na playlist` : `Adicionar ${titulo}`}
      className={`foco-claro flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-[var(--ds-mov-rapido)] active:scale-90 ${
        tem
          ? "bg-[var(--ds-surface)] text-[var(--ds-texto-2)]"
          : sobreCapa
            ? "bg-[var(--ds-destaque)] text-sobre-destaque shadow-[0_4px_10px_-4px_rgba(0,0,0,0.7)]"
            : "text-[var(--ds-destaque)] hover:bg-[var(--ds-surface)]"
      }`}
    >
      {tem ? <Check aria-hidden="true" weight="bold" className="size-5" /> : <Plus aria-hidden="true" weight="bold" className="size-5" />}
    </button>
  );
}

/** Linhas com alça (arrastar reordena) e gesto de deslizar para a esquerda (remove). Teclado: alça com ↑/↓. */
function ListaArrastavel({
  faixas,
  setFaixas,
  remover,
  linhas,
}: {
  faixas: FaixaListada[];
  setFaixas: (f: FaixaListada[]) => void;
  remover: (f: FaixaListada) => void;
  linhas: RefObject<Map<string, HTMLElement>>;
}) {
  const [arraste, setArraste] = useState<{ id: string; y0: number; dy: number } | null>(null);
  const [deslize, setDeslize] = useState<{ id: string; x0: number; dx: number } | null>(null);
  const de = arraste ? faixas.findIndex((f) => f.id === arraste.id) : -1;
  const para = arraste ? Math.max(0, Math.min(faixas.length - 1, de + Math.round(arraste.dy / ALTURA_LINHA))) : -1;

  function soltar() {
    if (arraste && de !== para) setFaixas(reordenar(faixas, de, para));
    setArraste(null);
  }

  function fimDeslize(f: FaixaListada) {
    if (deslize && deslize.dx < -LIMIAR_DESLIZE) remover(f);
    setDeslize(null);
  }

  return (
    <ol className="flex flex-col" data-testid="faixas-v2">
      {faixas.map((f, i) => {
        let y = 0;
        if (arraste) {
          if (f.id === arraste.id) y = arraste.dy;
          else if (de < para && i > de && i <= para) y = -ALTURA_LINHA;
          else if (de > para && i >= para && i < de) y = ALTURA_LINHA;
        }
        const x = deslize?.id === f.id ? Math.min(0, deslize.dx) : 0;
        const ativo = arraste?.id === f.id;
        return (
          <li
            key={f.id}
            ref={(el) => { if (el) linhas.current.set(f.id, el); else linhas.current.delete(f.id); }}
            className="relative h-16 overflow-hidden rounded-lg"
            style={{ transform: `translateY(${y}px)`, transition: ativo ? "none" : "transform var(--ds-mov) var(--ds-ease)", zIndex: ativo ? 10 : undefined }}
          >
            {x < 0 && <span aria-hidden="true" className="absolute inset-y-0 right-0 flex items-center px-4 text-sm font-semibold text-[var(--ds-erro)]">Remover</span>}
            <div
              className={`relative flex h-full touch-pan-y items-center gap-2 rounded-lg ${ativo || x < 0 ? "bg-[var(--ds-surface-2)]" : ""} ${ativo ? "shadow-[0_8px_20px_-8px_rgba(0,0,0,0.7)]" : ""}`}
              style={{ transform: `translateX(${x}px)`, transition: deslize?.id === f.id ? "none" : "transform var(--ds-mov) var(--ds-ease)" }}
              onPointerDown={(e: PEvent) => { if (!(e.target as HTMLElement).closest("button")) setDeslize({ id: f.id, x0: e.clientX, dx: 0 }); }}
              onPointerMove={(e: PEvent) => { if (deslize?.id === f.id) setDeslize({ ...deslize, dx: e.clientX - deslize.x0 }); }}
              onPointerUp={() => fimDeslize(f)}
              onPointerCancel={() => setDeslize(null)}
            >
              <button
                type="button"
                aria-label={`Mover ${f.title} (posição ${i + 1} de ${faixas.length})`}
                className="foco-claro flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[var(--ds-texto-2)] active:cursor-grabbing"
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setArraste({ id: f.id, y0: e.clientY, dy: 0 }); }}
                onPointerMove={(e) => { if (arraste?.id === f.id) setArraste({ ...arraste, dy: e.clientY - arraste.y0 }); }}
                onPointerUp={soltar}
                onPointerCancel={() => setArraste(null)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); setFaixas(reordenar(faixas, i, i - 1)); }
                  if (e.key === "ArrowDown" && i < faixas.length - 1) { e.preventDefault(); setFaixas(reordenar(faixas, i, i + 1)); }
                }}
              >
                <Alca aria-hidden="true" weight="bold" className="size-5" />
              </button>
              <span data-capa className="block"><Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-12" /></span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{f.title}</span>
                <span className="truncate text-sm text-[var(--ds-texto-2)]">{f.artistName}</span>
              </span>
              <button type="button" onClick={() => remover(f)} aria-label={`Remover ${f.title}`} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-lg text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]">
                <Fechar aria-hidden="true" className="size-5" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
