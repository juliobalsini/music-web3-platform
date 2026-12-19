"use client";

import {
  CameraIcon as Camera,
  CheckIcon as Check,
  LinkSimpleIcon as Elo,
  MapPinIcon as Pino,
  PlusIcon as Mais,
  QuotesIcon as Aspas,
  TextAlignLeftIcon as Texto,
  WarningCircleIcon as Alerta,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { salvarCampoPerfil } from "@/app/perfil/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { IconeRede, LinksRedes } from "@/components/perfil-linhas";
import { faltasDoPerfil, type CampoPerfil, type Falta } from "@/lib/perfil/edicao";
import { MAX_MOODS, MOODS } from "@/lib/perfil/identidade";
import { adicionarLink, MAX_LINKS, moverLink, reconhecerLink, ROTULO_REDE, type LinkPerfil } from "@/lib/perfil/links";

/**
 * Edição no próprio perfil (#405, fatia 3). O dono vê o perfil igual ao público e um botão discreto "Editar perfil";
 * no modo edição, nome, cidade, frase, sobre, moods e links ficam editáveis no lugar e cada campo salva sozinho ao sair
 * dele. "Pronto" sai do modo. Links: ícones grandes; "+" abre uma gaveta para colar link ou @; segurar remove; arrastar
 * reordena (teclado: setas movem, Delete remove).
 */

export type ValoresPerfil = {
  nome: string;
  local: string;
  frase: string;
  sobre: string;
  moods: string[];
  links: LinkPerfil[];
  foto: boolean;
  artista: boolean;
};

type Estado = "" | "salvando" | "salvo" | { erro: string; desfazer?: () => void };

type Ctx = {
  editando: boolean;
  valores: ValoresPerfil;
  salvar: <K extends CampoPerfil>(campo: K, valor: K extends "links" ? LinkPerfil[] : K extends "moods" ? string[] : string, desfazer?: () => void) => void;
};

const Contexto = createContext<Ctx | null>(null);
const BotaoCtx = createContext<{ editando: boolean; alternar: () => void } | null>(null);

const ID_CAMPO: Record<Falta, string> = { foto: "", frase: "adicionar-bio", local: "campo-local", links: "mais-link", sobre: "adicionar-sobre" };

export function EdicaoPerfil({ inicial, children }: { inicial: ValoresPerfil; children: ReactNode }) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [valores, setValores] = useState(inicial);
  const [estado, setEstado] = useState<Estado>("");
  const [, iniciar] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const salvar: Ctx["salvar"] = (campo, valor) => {
    const anterior = valores;
    const chave = campo === "links" ? "links" : campo;
    setValores((v) => ({ ...v, [chave]: valor }));
    setEstado("salvando");
    if (timer.current) clearTimeout(timer.current);
    const enviado = campo === "links" ? (valor as LinkPerfil[]).map((l) => l.url) : valor;
    iniciar(async () => {
      const r = await salvarCampoPerfil(campo, enviado).catch(() => ({ ok: false as const, erro: "Sem conexão. Tente de novo." }));
      if (r.ok) {
        setEstado("salvo");
        timer.current = setTimeout(() => setEstado(""), 1800);
      } else {
        setValores(anterior);
        setEstado({ erro: r.erro });
        timer.current = setTimeout(() => setEstado(""), 4000);
      }
    });
  };

  const alternar = () => {
    if (editando) router.refresh();
    setEditando(!editando);
  };

  return (
    <BotaoCtx value={{ editando, alternar }}>
      <Contexto value={{ editando, valores, salvar }}>
        {children}
        <p
          role="status"
          data-testid="salvo"
          className={`fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[var(--ds-surface-2)] px-3 py-1.5 text-sm font-semibold shadow-md transition-opacity duration-[var(--ds-mov)] ${estado ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          {estado === "salvo" && <Check aria-hidden="true" className="size-4 text-[var(--ds-ok)]" />}
          {typeof estado === "object" && <Alerta aria-hidden="true" className="size-4 text-[var(--ds-erro)]" />}
          {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo" : typeof estado === "object" ? estado.erro : ""}
        </p>
      </Contexto>
    </BotaoCtx>
  );
}

/** "Editar perfil" (discreto) ou "Pronto" (destaque). Fora do perfil do dono, nada. */
export function BotaoEditarPerfil() {
  const c = use(BotaoCtx);
  if (!c) return null;
  return c.editando ? (
    <button type="button" onClick={c.alternar} data-testid="pronto" className="foco-claro min-h-11 rounded-full bg-[var(--ds-destaque)] px-5 text-sm font-bold text-[var(--ds-sobre-destaque)]">
      Pronto
    </button>
  ) : (
    <button type="button" onClick={c.alternar} data-testid="editar-perfil" className="foco-claro min-h-11 rounded-full border border-[var(--ds-borda)] px-4 text-sm font-semibold text-[var(--ds-texto)] hover:bg-[var(--ds-surface)]">
      Editar perfil
    </button>
  );
}

const campoBase = "w-full rounded-lg border border-dashed px-2 py-1 focus-visible:border-solid focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--ds-destaque)]";
const fundoCampo = "border-[var(--ds-borda)] bg-[var(--ds-surface)] text-[var(--ds-texto)] placeholder:text-[var(--ds-texto-2)]";
/** Sobre a foto do topo (texto branco sobre degradê escuro em qualquer tema). */
const fundoFoto = "border-white/50 bg-black/60 text-white placeholder:text-white/70";

/**
 * Texto do perfil que vira campo no modo edição. Fora dele mostra `children` (a versão pública). Sair do campo ou
 * Enter salva; Esc desfaz.
 */
export function CampoNoLugar({
  campo,
  rotulo,
  vazio,
  max,
  multilinha = false,
  sobreFoto = false,
  className = "",
  children,
}: {
  campo: "nome" | "local" | "frase" | "sobre";
  rotulo: string;
  vazio: string;
  max: number;
  multilinha?: boolean;
  sobreFoto?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const c = use(Contexto);
  if (!c?.editando) return <>{children}</>;
  return <Campo key={campo} c={c} campo={campo} rotulo={rotulo} vazio={vazio} max={max} multilinha={multilinha} className={`${sobreFoto ? fundoFoto : fundoCampo} ${className}`} />;
}

function Campo({ c, campo, rotulo, vazio, max, multilinha, className }: { c: Ctx; campo: "nome" | "local" | "frase" | "sobre"; rotulo: string; vazio: string; max: number; multilinha: boolean; className: string }) {
  const salvo = c.valores[campo];
  const [rascunho, setRascunho] = useState(salvo);
  const gravar = () => {
    const t = rascunho.trim();
    if (t === salvo.trim()) return;
    if (campo === "nome" && !t) return setRascunho(salvo);
    c.salvar(campo, t);
  };
  const comum = {
    id: `campo-${campo}`,
    "aria-label": rotulo,
    placeholder: vazio,
    value: rascunho,
    maxLength: max,
    autoComplete: "off",
    onBlur: gravar,
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === "Escape") {
        setRascunho(salvo);
        e.currentTarget.blur();
      }
      if (e.key === "Enter" && !(multilinha && e.shiftKey)) {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    className: `${campoBase} ${className}`,
  };
  return multilinha ? (
    <textarea {...comum} name={campo} rows={campo === "sobre" ? 5 : 2} onChange={(e) => setRascunho(e.target.value)} className={`${comum.className} resize-none`} />
  ) : (
    <input {...comum} name={campo} type="text" onChange={(e) => setRascunho(e.target.value)} />
  );
}

/**
 * Bio como no Instagram (#459): sem campo vazio. No modo edição, a bio atual (ou a linha discreta "+ Adicionar bio")
 * abre um editor focado em tela cheia (limite 150, contador sutil, "Pronto"); salva ao concluir. O "Sobre" longo do
 * artista usa o mesmo editor ("+ Adicionar sobre", até 1000).
 */
export function BioNoLugar({ campo = "frase", children }: { campo?: "frase" | "sobre"; children?: ReactNode }) {
  const c = use(Contexto);
  const [aberto, setAberto] = useState(false);
  if (!c?.editando) return <>{children}</>;
  const sobre = campo === "sobre";
  const max = sobre ? 1000 : 150;
  const atual = c.valores[campo];
  const nome = sobre ? "Sobre" : "Bio";
  return (
    <>
      <button
        type="button"
        id={sobre ? "adicionar-sobre" : "adicionar-bio"}
        data-testid={sobre ? "adicionar-sobre" : "adicionar-bio"}
        onClick={() => setAberto(true)}
        aria-label={atual ? `Editar ${nome.toLowerCase()}` : `Adicionar ${nome.toLowerCase()}`}
        className={`foco-claro min-h-11 w-fit max-w-full rounded-lg text-left ${atual ? "text-pretty text-lg leading-snug text-[var(--ds-texto)]" : "flex items-center gap-1.5 px-1 text-sm font-semibold text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"}`}
      >
        {atual ? <span className={sobre ? "line-clamp-3" : ""}>{atual}</span> : <><Mais aria-hidden="true" className="size-4" /> Adicionar {nome.toLowerCase()}</>}
      </button>
      {aberto && <EditorFocado key={campo} nome={nome} max={max} inicial={atual} aoConcluir={(t) => { setAberto(false); if (t !== atual.trim()) c.salvar(campo, t); }} />}
    </>
  );
}

/** Editor em tela cheia: texto, teclado, contador sutil e "Pronto". Esc ou Pronto concluem (nada se perde). */
function EditorFocado({ nome, max, inicial, aoConcluir }: { nome: string; max: number; inicial: string; aoConcluir: (t: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [texto, setTexto] = useState(inicial);
  const fechado = useRef(false);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    area.current?.focus();
    area.current?.setSelectionRange(inicial.length, inicial.length);
  }, [inicial.length]);
  const concluir = () => {
    if (fechado.current) return;
    fechado.current = true;
    aoConcluir(texto.replace(/[ \t]+/g, " ").trim());
  };
  return (
    <dialog ref={ref} aria-label={nome} onClose={concluir} className="m-0 h-dvh max-h-none w-full max-w-none bg-[var(--ds-bg)] p-0 text-[var(--ds-texto)]">
      <div className="mx-auto flex h-full max-w-md flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{nome}</h2>
          <button type="button" onClick={() => ref.current?.close()} data-testid="bio-pronto" className="foco-claro min-h-11 rounded-full bg-[var(--ds-destaque)] px-5 text-sm font-bold text-[var(--ds-sobre-destaque)]">
            Pronto
          </button>
        </div>
        <textarea
          ref={area}
          name="bio"
          aria-label={nome}
          value={texto}
          maxLength={max}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && max <= 150) {
              e.preventDefault();
              ref.current?.close();
            }
          }}
          className="min-h-0 w-full flex-1 resize-none bg-transparent text-lg leading-snug placeholder:text-[var(--ds-texto-2)] focus-visible:outline-none"
          placeholder={max <= 150 ? "Uma frase sobre você" : "Sua história, influências, o que você toca…"}
        />
        <p aria-live="polite" className={`text-right text-xs ${texto.length >= max - 10 ? "text-[var(--ds-texto)]" : "text-[var(--ds-texto-2)]"}`}>
          {texto.length}/{max}
        </p>
      </div>
    </dialog>
  );
}

/** Sobre e moods: no modo edição aparecem logo abaixo dos links (o público os vê na aba Artista). */
export function SobreEMoodsNoLugar() {
  const c = use(Contexto);
  if (!c?.editando) return null;
  const { moods, artista } = c.valores;
  const livres = moods.filter((m) => !(MOODS as readonly string[]).includes(m));
  const opcoes = [...MOODS, ...livres];
  const alternar = (m: string) => {
    const tem = moods.includes(m);
    if (!tem && moods.length >= MAX_MOODS) return;
    c.salvar("moods", tem ? moods.filter((x) => x !== m) : [...moods, m]);
  };
  return (
    <div className="flex flex-col gap-4" data-testid="edicao-extra">
      {artista && <BioNoLugar campo="sobre" />}
      {artista && (
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Moods (até {MAX_MOODS})</legend>
          <ul className="flex flex-wrap gap-2">
            {opcoes.map((m) => {
              const ligado = moods.includes(m);
              return (
                <li key={m}>
                  <button
                    type="button"
                    aria-pressed={ligado}
                    onClick={() => alternar(m)}
                    data-testid="mood-edicao"
                    className={`foco-claro min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${ligado ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface)] text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]"}`}
                  >
                    {m}
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}
    </div>
  );
}

const ICONE_FALTA: Record<Falta, { I: typeof Camera; rotulo: string }> = {
  foto: { I: Camera, rotulo: "Foto" },
  frase: { I: Aspas, rotulo: "Frase" },
  local: { I: Pino, rotulo: "Cidade" },
  links: { I: Elo, rotulo: "Links" },
  sobre: { I: Texto, rotulo: "Sobre" },
};

/** Perfil incompleto (#405 item 7): só no modo edição, ícones discretos do que falta; tocar leva ao campo. */
export function FaltasNoPerfil() {
  const c = use(Contexto);
  if (!c?.editando) return null;
  const v = c.valores;
  const faltas = faltasDoPerfil({ foto: v.foto, frase: v.frase, local: v.local, links: v.links.length, sobre: v.sobre }).filter((f) => f !== "sobre" || v.artista);
  if (faltas.length === 0) return null;
  const classe = "foco-claro flex size-11 items-center justify-center rounded-full text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]";
  return (
    <ul aria-label="Falta no perfil" data-testid="faltas-perfil" className="flex w-fit flex-wrap items-center rounded-full bg-[var(--ds-surface)] px-1">
      <li aria-hidden="true" className="pl-3 pr-1">
        <Alerta className="size-4 text-[var(--ds-texto-2)]" />
      </li>
      {faltas.map((f) => {
        const { I, rotulo } = ICONE_FALTA[f];
        return (
          <li key={f}>
            {f === "foto" ? (
              <Link href="/ajustes#conta" aria-label={`Falta: ${rotulo}`} className={classe}>
                <I aria-hidden="true" className="size-5" />
              </Link>
            ) : (
              <button type="button" aria-label={`Falta: ${rotulo}`} onClick={() => document.getElementById(ID_CAMPO[f])?.focus()} className={classe}>
                <I aria-hidden="true" className="size-5" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const SEGURAR_MS = 600;

/** Links do perfil: só leitura fora do modo edição; nele, ícones que se arrastam, somem ao segurar, e "+". */
export function LinksNoLugar({ links }: { links: LinkPerfil[] }) {
  const c = use(Contexto);
  if (!c?.editando) return <LinksRedes links={c ? c.valores.links : links} />;
  return <EditorLinks c={c} />;
}

function EditorLinks({ c }: { c: Ctx }) {
  const links = c.valores.links;
  const [gaveta, setGaveta] = useState(false);
  const [entrada, setEntrada] = useState("");
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [ordem, setOrdem] = useState<LinkPerfil[] | null>(null);
  const [segurando, setSegurando] = useState<number | null>(null);
  const toque = useRef<{ i: number; x: number; y: number; t: ReturnType<typeof setTimeout> | null; arrastou: boolean } | null>(null);
  const previa = entrada.trim() ? reconhecerLink(entrada) : null;
  const vista = ordem ?? links;

  const remover = (i: number) => c.salvar("links", links.filter((_, j) => j !== i));
  const fimToque = () => {
    if (toque.current?.t) clearTimeout(toque.current.t);
    toque.current = null;
    setSegurando(null);
  };

  return (
    <section aria-label="Links" data-testid="editor-links" className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-2">
        {vista.map((l, i) => (
          <li key={l.url} data-i={i}>
            <button
              type="button"
              data-testid="link-edicao"
              aria-label={`${ROTULO_REDE[l.rede]}: ${l.rotulo}. Segure para tirar; arraste ou use as setas para mover; Delete tira`}
              onKeyDown={(e) => {
                if (e.key === "Delete" || e.key === "Backspace") {
                  e.preventDefault();
                  remover(i);
                  return;
                }
                const d = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0;
                if (!d || i + d < 0 || i + d >= links.length) return;
                e.preventDefault();
                c.salvar("links", moverLink(links, i, i + d));
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setSegurando(i);
                toque.current = {
                  i,
                  x: e.clientX,
                  y: e.clientY,
                  arrastou: false,
                  t: setTimeout(() => {
                    if (toque.current && !toque.current.arrastou) {
                      remover(i);
                      fimToque();
                    }
                  }, SEGURAR_MS),
                };
              }}
              onPointerMove={(e) => {
                const t = toque.current;
                if (!t) return;
                if (!t.arrastou && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 8) {
                  t.arrastou = true;
                  if (t.t) clearTimeout(t.t);
                  setSegurando(null);
                  setArrastando(t.i);
                  setOrdem(links);
                }
                if (!t.arrastou) return;
                const alvo = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.i !== undefined) as HTMLElement | undefined;
                const para = alvo ? Number(alvo.dataset.i) : NaN;
                if (Number.isInteger(para) && para !== t.i) {
                  setOrdem((o) => moverLink(o ?? links, t.i, para));
                  t.i = para;
                  setArrastando(para);
                }
              }}
              onPointerUp={() => {
                const t = toque.current;
                if (t?.arrastou && ordem && ordem.some((l, j) => l.url !== links[j]?.url)) c.salvar("links", ordem);
                setOrdem(null);
                setArrastando(null);
                fimToque();
              }}
              onPointerCancel={() => {
                setOrdem(null);
                setArrastando(null);
                fimToque();
              }}
              onContextMenu={(e) => e.preventDefault()}
              style={{ touchAction: "none", WebkitTouchCallout: "none" }}
              className={`foco-claro relative flex size-12 select-none items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] transition-[transform,opacity] duration-[var(--ds-mov)] ${arrastando === i ? "scale-110 opacity-70 shadow-md" : ""} ${segurando === i ? "ds-segurar" : ""}`}
            >
              <IconeRede rede={l.rede} className="size-6" />
            </button>
          </li>
        ))}
        {links.length < MAX_LINKS && (
          <li>
            <button
              type="button"
              id="mais-link"
              onClick={() => setGaveta(true)}
              aria-label="Adicionar link"
              data-testid="adicionar-link"
              className="foco-claro flex size-12 items-center justify-center rounded-full border border-dashed border-[var(--ds-borda)] text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
            >
              <Mais aria-hidden="true" className="size-6" />
            </button>
          </li>
        )}
      </ul>
      <PainelInferior aberto={gaveta} aoFechar={() => setGaveta(false)} titulo="Adicionar link">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!previa) return;
            c.salvar("links", adicionarLink(links, previa));
            setEntrada("");
            setGaveta(false);
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex min-h-12 items-center gap-2 rounded-xl bg-[var(--ds-surface)] pl-3 focus-within:outline-2 focus-within:outline-[var(--ds-destaque)]">
            {previa ? <IconeRede rede={previa.rede} className="size-6 shrink-0 text-[var(--ds-destaque)]" /> : <Elo aria-hidden="true" className="size-6 shrink-0 text-[var(--ds-texto-2)]" />}
            <input
              name="link"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              aria-label="Link ou @"
              placeholder="Cole um link ou @"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              className="min-w-0 flex-1 bg-transparent py-3 placeholder:text-[var(--ds-texto-2)] focus-visible:outline-none"
            />
          </div>
          <p aria-live="polite" className="min-h-5 text-sm text-[var(--ds-texto-2)]">
            {previa ? `${ROTULO_REDE[previa.rede]} · ${previa.rotulo}` : ""}
          </p>
          <button type="submit" disabled={!previa} className="foco-claro min-h-12 rounded-full bg-[var(--ds-destaque)] font-bold text-[var(--ds-sobre-destaque)] disabled:opacity-40">
            Adicionar
          </button>
        </form>
      </PainelInferior>
    </section>
  );
}

/** Conteúdo que só existe no modo Editar (⋯ das faixas, destaques, ajustes do artista; #428). */
export function SoNaEdicao({ children }: { children: ReactNode }) {
  const c = use(BotaoCtx);
  return c?.editando ? <>{children}</> : null;
}
