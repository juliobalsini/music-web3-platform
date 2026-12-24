"use client";

import { CaretLeftIcon as ChevronLeft, CaretRightIcon as ChevronRight, QuestionIcon as CircleHelp, DotsThreeIcon as Ellipsis, XIcon as X, type Icon as LucideIcon } from "@phosphor-icons/react";
import { createContext, use, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";

/**
 * Abas segmentadas (controladas) com indicador que desliza até a aba ativa. Teclas ← → movem a seleção; alvo mínimo
 * 44 px. O deslize respeita "reduzir movimento" (sistema e Configurações).
 */
export function Abas<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
}: {
  opcoes: readonly { id: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  const mover = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    aoMudar(opcoes[(i + d + opcoes.length) % opcoes.length].id);
  };
  const ativa = Math.max(0, opcoes.findIndex((o) => o.id === valor));
  return (
    <div role="radiogroup" aria-label={rotulo} className="relative flex rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-1">
      <span
        aria-hidden="true"
        style={{ width: `calc((100% - 0.5rem) / ${opcoes.length})`, transform: `translateX(${ativa * 100}%)` }}
        className="absolute inset-y-1 left-1 rounded-lg bg-[var(--ds-destaque)] transition-transform duration-[var(--ds-mov)] ease-[var(--ds-ease)] motion-reduce:transition-none"
      />
      {opcoes.map((o, i) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={valor === o.id}
          tabIndex={valor === o.id ? 0 : -1}
          onClick={() => aoMudar(o.id)}
          onKeyDown={(e) => mover(e, i)}
          className={`relative min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors duration-[var(--ds-mov)] ${
            valor === o.id ? "text-[var(--ds-sobre-destaque)]" : "text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
          }`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

/** Controle segmentado: rádios nativos (setas do teclado, leitor de tela), alvos de 48 px. */
export function Segmentado<T extends string>({
  titulo,
  nome,
  valores,
  opcoes,
  valor,
  aoMudar,
}: {
  titulo: string;
  nome: string;
  valores: readonly T[];
  opcoes: Record<T, { nome: string; Icone?: LucideIcon }>;
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3 p-4">
      <legend className="float-left mb-1 font-semibold">{titulo}</legend>
      <div
        style={{ gridTemplateColumns: `repeat(${valores.length}, minmax(0, 1fr))` }}
        className="clear-left grid gap-1 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-1"
      >
        {valores.map((v) => {
          const { nome: rotulo, Icone } = opcoes[v];
          return (
            <label key={v} className="relative cursor-pointer">
              <input
                type="radio"
                name={nome}
                value={v}
                checked={valor === v}
                onChange={() => aoMudar(v)}
                data-testid={`pref-${nome}-${v}`}
                className="peer sr-only"
              />
              <span className="flex min-h-12 items-center justify-center gap-2 rounded-[calc(var(--ds-raio)-0.25rem)] px-1 text-sm font-semibold text-[var(--ds-texto-2)] transition-colors duration-[var(--ds-mov-rapido)] peer-checked:bg-[var(--ds-surface-2)] peer-checked:text-[var(--ds-texto)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ds-destaque)]">
                {Icone && <Icone className="size-4" aria-hidden="true" />}
                {rotulo}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Painel inferior (bottom sheet): diálogo modal, fecha com Esc, toque fora ou no ×. */
export function PainelInferior({ aberto, aoFechar, titulo, children }: { aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && aoFechar()}
      className="ds-subir m-0 mt-auto w-full max-w-none rounded-t-2xl bg-[var(--ds-bg)] p-0 text-[var(--ds-texto)] backdrop:bg-black/60"
    >
      <div className="mx-auto flex max-w-md flex-col gap-4 p-5 pb-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{titulo}</h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="grid size-11 place-items-center rounded-full bg-[var(--ds-surface)]">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export type ItemMenu = { rotulo: string; aoEscolher: () => void; perigo?: boolean };

/** Menu ⋯: botão com 44 px, lista de ações; fecha com Esc, toque fora ou ao escolher. */
export function MenuMais({ itens, rotulo = "Mais ações" }: { itens: ItemMenu[]; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  return (
    <div ref={raiz} className="relative">
      <button type="button" aria-label={rotulo} aria-haspopup="menu" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto((v) => !v)} className="grid size-11 place-items-center rounded-full text-[var(--ds-texto-2)]">
        <Ellipsis className="size-5" aria-hidden="true" />
      </button>
      {aberto && (
        <ul id={id} role="menu" className="absolute right-0 z-30 mt-1 min-w-44 rounded-[var(--ds-raio)] border border-[var(--ds-borda)] bg-[var(--ds-bg)] p-1 shadow-lg">
          {itens.map((i) => (
            <li key={i.rotulo} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAberto(false);
                  i.aoEscolher();
                }}
                className={`flex min-h-11 w-full items-center rounded-lg px-3 text-left hover:bg-[var(--ds-surface)] ${i.perigo ? "text-[var(--ds-erro)]" : "text-[var(--ds-texto)]"}`}
              >
                {i.rotulo}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Ajuda que abre ao tocar: textos explicativos longos saem da tela e ficam atrás deste botão. */
export function Ajuda({ titulo = "Ajuda", children }: { titulo?: string; children: ReactNode }) {
  return (
    <details className="group rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-[var(--ds-texto-2)]">
        <CircleHelp className="size-4" aria-hidden="true" />
        {titulo}
      </summary>
      <div className="pb-3 text-pretty text-sm text-[var(--ds-texto-2)]">{children}</div>
    </details>
  );
}

/** Interruptor (role=switch) em linha de lista: título, apoio curto opcional e estado também em texto para leitores de tela. */
export function Interruptor({
  titulo,
  apoio,
  ligado,
  aoMudar,
  desabilitado = false,
  testId,
}: {
  titulo: string;
  apoio?: string;
  ligado: boolean;
  aoMudar: (v: boolean) => void;
  desabilitado?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      disabled={desabilitado}
      data-testid={testId}
      onClick={() => aoMudar(!ligado)}
      className="foco-claro flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left disabled:opacity-60"
    >
      <span className="min-w-0">
        <span className="block font-semibold">{titulo}</span>
        {apoio && <span className="block text-sm text-[var(--ds-texto-2)] text-pretty">{apoio}</span>}
      </span>
      <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-[var(--ds-mov-rapido)] ${ligado ? "bg-[var(--ds-destaque)]" : "bg-tinta/25"}`}>
        <span className={`size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.35)] transition-transform duration-[var(--ds-mov-rapido)] ease-[var(--ds-ease)] ${ligado ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

/** Estado da Prateleira para o Trilho dentro dela: lista aberta em grade ("Ver tudo") e id da lista. */
const PrateleiraCtx = createContext<{ aberta: boolean; idLista: string; idTitulo: string } | null>(null);

/** Acima disso a Prateleira oferece "Ver tudo". */
export const LIMITE_TRILHO = 8;

/**
 * Prateleira: seção com título (e apoio opcional) e um Trilho. Com mais de 8 itens, "Ver tudo" ao lado do título abre a
 * lista completa em grade, no lugar (sem nova página); "Ver menos" volta ao trilho.
 */
export function Prateleira({
  titulo,
  apoio,
  total,
  nivel = 2,
  children,
  ...resto
}: { titulo: ReactNode; apoio?: ReactNode; total: number; nivel?: 2 | 3 } & Omit<ComponentPropsWithoutRef<"section">, "title">) {
  const [aberta, setAberta] = useState(false);
  const idTitulo = useId();
  const idLista = useId();
  const Titulo = nivel === 3 ? "h3" : "h2";
  return (
    <section aria-labelledby={idTitulo} {...resto} className={`flex flex-col gap-2 ${resto.className ?? ""}`}>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <Titulo id={idTitulo} className="text-lg font-bold">{titulo}</Titulo>
          {apoio && <p className="text-sm text-[var(--ds-texto-2)]">{apoio}</p>}
        </div>
        {total > LIMITE_TRILHO && (
          <button
            type="button"
            aria-expanded={aberta}
            aria-controls={idLista}
            onClick={() => setAberta((a) => !a)}
            className="foco-claro -mr-2 inline-flex min-h-11 shrink-0 items-center rounded-full px-2 text-sm font-semibold text-brand hover:underline"
          >
            {aberta ? "Ver menos" : "Ver tudo"}
          </button>
        )}
      </div>
      <PrateleiraCtx value={{ aberta, idLista, idTitulo }}>{children}</PrateleiraCtx>
    </section>
  );
}

/**
 * Trilho: lista horizontal de cards. Sem barra de rolagem visível (toque, mouse, teclado e setas seguem funcionando),
 * encaixe suave (scroll-snap), margem alinhada à página e setas discretas no desktop, ocultas no início/fim.
 * `visiveis`: quantos cards inteiros cabem; a largura sai da tela, e o próximo aparece cortado (~20%) na borda.
 * Dentro de uma Prateleira aberta ("Ver tudo"), vira grade com todos os itens.
 */
export function Trilho({ children, className = "", visiveis, style, ...resto }: ComponentPropsWithoutRef<"ul"> & { visiveis?: number }) {
  const prateleira = use(PrateleiraCtx);
  const ref = useRef<HTMLUListElement>(null);
  const [pode, setPode] = useState({ esq: false, dir: false });
  const aberta = prateleira?.aberta ?? false;
  useEffect(() => {
    const el = ref.current;
    if (!el || aberta) return;
    const medir = () => setPode({ esq: el.scrollLeft > 4, dir: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", medir);
      ro.disconnect();
    };
  }, [aberta]);
  // Lista rolável e focável: rótulo vem do título da Prateleira (a menos que o uso traga o seu).
  const rotulo = resto["aria-label"] || resto["aria-labelledby"] ? {} : { "aria-labelledby": prateleira?.idTitulo };
  const n = visiveis ? ({ "--trilho-n": visiveis } as CSSProperties) : undefined;
  if (aberta) {
    // Grade com uma coluna a mais que o trilho (cards menores); sem `visiveis`, os itens mantêm a largura e quebram linha.
    const grade = visiveis ? { gridTemplateColumns: `repeat(${visiveis + 1}, minmax(0, 1fr))` } : undefined;
    return (
      <ul id={prateleira?.idLista} {...rotulo} {...resto} style={{ ...style, ...grade }} className={`${visiveis ? "grid" : "flex flex-wrap"} gap-3 pb-1 ${className}`}>
        {children}
      </ul>
    );
  }
  const mover = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const seta = "foco-claro absolute top-1/3 z-10 hidden size-9 items-center justify-center rounded-full bg-[var(--ds-fundo)]/85 text-[var(--ds-texto)] shadow-md backdrop-blur-sm [@media(hover:hover)]:flex";
  return (
    <div className="group/trilho relative">
      <ul
        ref={ref}
        id={prateleira?.idLista}
        tabIndex={0}
        {...rotulo}
        {...resto}
        style={{ ...style, ...n }}
        className={`trilho ${visiveis ? "trilho-n" : ""} -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 ${className}`}
      >
        {children}
      </ul>
      {pode.esq && (
        <button type="button" aria-label="Rolar para a esquerda" onClick={() => mover(-1)} className={`${seta} left-1 opacity-0 group-hover/trilho:opacity-100 focus-visible:opacity-100`}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
      )}
      {pode.dir && (
        <button type="button" aria-label="Rolar para a direita" onClick={() => mover(1)} className={`${seta} right-1 opacity-0 group-hover/trilho:opacity-100 focus-visible:opacity-100`}>
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      )}
    </div>
  );
}
