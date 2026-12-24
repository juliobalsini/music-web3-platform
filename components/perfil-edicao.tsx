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
import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { definirOucaPrimeiro, salvarCampoPerfil } from "@/app/perfil/actions";
import { PainelInferior } from "@/components/ds/interativos";
import { GavetaCapa } from "@/components/gaveta-capa";
import { GavetaFoto } from "@/components/gaveta-foto";
import { IconeRede, LinksRedes } from "@/components/perfil-linhas";
import { Mensagem } from "@/components/ui";
import { sugerirCidades } from "@/lib/perfil/cidades";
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
  /** A foto atual é a própria (enviada na radioOn), não a do Google. */
  fotoPropria: boolean;
  /** Id do dono (rota de envio da foto). */
  donoId: string;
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

const ID_CAMPO: Record<Falta, string> = { foto: "", frase: "campo-frase", local: "campo-local", links: "mais-link", sobre: "campo-sobre" };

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
  const sugestoes = campo === "local" && rascunho !== salvo ? sugerirCidades(rascunho) : [];
  const escolher = (cidade: string) => {
    setRascunho(cidade);
    c.salvar("local", cidade);
  };
  return multilinha ? (
    <textarea {...comum} name={campo} rows={campo === "sobre" ? 5 : 2} onChange={(e) => setRascunho(e.target.value)} className={`${comum.className} resize-none`} />
  ) : (
    <>
      <input {...comum} name={campo} type="text" onChange={(e) => setRascunho(e.target.value)} />
      {sugestoes.length > 0 && (
        <ul aria-label="Sugestões de cidade" data-testid="sugestoes-cidade" className="flex flex-wrap gap-2 py-1">
          {sugestoes.map((s) => (
            <li key={s}>
              {/* onPointerDown antes do blur do campo, para o toque não se perder */}
              <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => escolher(s)} className="foco-claro min-h-11 rounded-full bg-[var(--ds-surface)] px-4 text-sm font-semibold text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]">
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}


/**
 * Editor focado (#459): tela cheia com texto, teclado, contador sutil e "Pronto". Sem rótulos nem caixas de formulário.
 * Salva ao tocar em "Pronto" (ou ao fechar com texto alterado).
 */
function EditorFocado({ aberto, titulo, valor, max, aoSalvar, aoFechar }: { aberto: boolean; titulo: string; valor: string; max: number; aoSalvar: (v: string) => void; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState(valor);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      setTexto(valor);
      d.showModal();
    }
    if (!aberto && d.open) d.close();
  }, [aberto, valor]);
  const pronto = () => {
    const t = texto.trim();
    if (t !== valor.trim()) aoSalvar(t);
    aoFechar();
  };
  const perto = texto.length >= max - 20;
  return (
    <dialog ref={ref} aria-label={titulo} onClose={aoFechar} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[var(--ds-bg)] p-0 text-[var(--ds-texto)]">
      <div className="mx-auto flex h-full max-w-md flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={aoFechar} className="foco-claro min-h-11 rounded-full px-3 text-sm font-semibold text-[var(--ds-texto-2)]">
            Cancelar
          </button>
          <button type="button" onClick={pronto} data-testid="editor-focado-pronto" className="foco-claro min-h-11 rounded-full bg-[var(--ds-destaque)] px-5 text-sm font-bold text-[var(--ds-sobre-destaque)]">
            Pronto
          </button>
        </div>
        <textarea
          aria-label={titulo}
          name="editor-focado"
          value={texto}
          maxLength={max}
          autoFocus
          autoComplete="off"
          onChange={(e) => setTexto(e.target.value)}
          className="min-h-0 flex-1 resize-none bg-transparent text-lg leading-snug text-[var(--ds-texto)] placeholder:text-[var(--ds-texto-2)] focus-visible:outline-none"
        />
        <p aria-live="polite" className={`self-end text-xs tabular-nums ${perto ? "text-[var(--ds-texto)]" : "text-[var(--ds-texto-2)]"}`}>
          {texto.length}/{max}
        </p>
      </div>
    </dialog>
  );
}

/**
 * Bio (#459): no modo edição, sem campo vazio. Com texto, ele mesmo é o alvo de toque; sem texto, só a linha discreta
 * "+ Adicionar bio". Tocar abre o editor focado. Fora do modo edição mostra `children` (a versão pública).
 */
export function BioNoLugar({ children }: { children?: ReactNode }) {
  const c = use(Contexto);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener("radioon:editar-bio", abrir);
    return () => window.removeEventListener("radioon:editar-bio", abrir);
  }, []);
  if (!c?.editando) return <>{children}</>;
  const bio = c.valores.frase;
  return (
    <>
      <button
        type="button"
        id="campo-frase"
        data-testid="bio-editar"
        onClick={() => setAberto(true)}
        className={`foco-claro min-h-11 text-left ${bio ? "text-pretty text-lg leading-snug text-[var(--ds-texto)]" : "text-sm font-semibold text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"}`}
      >
        {bio || "+ Adicionar bio"}
      </button>
      <EditorFocado aberto={aberto} titulo="Bio" valor={bio} max={150} aoSalvar={(v) => c.salvar("frase", v)} aoFechar={() => setAberto(false)} />
    </>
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
      {artista && <SobreFocado />}
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Gêneros e climas (até {MAX_MOODS})</legend>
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
    </div>
  );
}

function SobreFocado() {
  const c = use(Contexto);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener("radioon:editar-sobre", abrir);
    return () => window.removeEventListener("radioon:editar-sobre", abrir);
  }, []);
  if (!c) return null;
  const sobre = c.valores.sobre;
  return (
    <>
      <button
        type="button"
        id="campo-sobre"
        data-testid="sobre-editar"
        onClick={() => setAberto(true)}
        className={`foco-claro min-h-11 text-left ${sobre ? "line-clamp-3 text-pretty text-[var(--ds-texto)]" : "text-sm font-semibold text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"}`}
      >
        {sobre || "+ Adicionar sobre"}
      </button>
      <EditorFocado aberto={aberto} titulo="Sobre" valor={sobre} max={1000} aoSalvar={(v) => c.salvar("sobre", v)} aoFechar={() => setAberto(false)} />
    </>
  );
}

const ICONE_FALTA: Record<Falta, { I: typeof Camera; rotulo: string }> = {
  foto: { I: Camera, rotulo: "Foto" },
  frase: { I: Aspas, rotulo: "Bio" },
  local: { I: Pino, rotulo: "Cidade" },
  links: { I: Elo, rotulo: "Links" },
  sobre: { I: Texto, rotulo: "Sobre" },
};

/** Cada ícone de "o que falta" leva direto ao alvo de toque (#459): bio e sobre abrem o editor focado. */
function atalho(f: Falta) {
  if (f === "foto") return void window.dispatchEvent(new Event("radioon:editar-foto"));
  if (f === "frase") return void window.dispatchEvent(new Event("radioon:editar-bio"));
  if (f === "sobre") return void window.dispatchEvent(new Event("radioon:editar-sobre"));
  const el = document.getElementById(ID_CAMPO[f]);
  el?.scrollIntoView({ block: "center" });
  el?.focus();
}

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
            <button type="button" aria-label={`Falta: ${rotulo}`} onClick={() => atalho(f)} className={classe}>
              <I aria-hidden="true" className="size-5" />
            </button>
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

/** Alvo de toque da foto (#459): câmera sobre a foto, só no modo edição; abre a gaveta com câmera, galeria e Google. */
export function FotoNoLugar() {
  const c = use(Contexto);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener("radioon:editar-foto", abrir);
    return () => window.removeEventListener("radioon:editar-foto", abrir);
  }, []);
  if (!c?.editando) return null;
  return (
    <>
      <button
        type="button"
        id="campo-foto"
        data-testid="foto-editar"
        aria-label="Trocar foto do perfil"
        onClick={() => setAberto(true)}
        className="foco-claro absolute bottom-0 right-0 z-10 grid size-11 place-items-center rounded-full bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)] shadow-md"
      >
        <Camera aria-hidden="true" className="size-5" />
      </button>
      <GavetaFoto userId={c.valores.donoId} propria={c.valores.fotoPropria} aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}

/** Alvo de toque da capa do perfil (#460): só no modo edição, no canto do topo; abre a gaveta câmera/galeria/remover. */
export function CapaNoLugar({ temCapa, emLinha = false }: { temCapa: boolean; emLinha?: boolean }) {
  const c = use(Contexto);
  const [aberto, setAberto] = useState(false);
  if (!c?.editando) return null;
  return (
    <>
      <button
        type="button"
        data-testid="capa-editar"
        onClick={() => setAberto(true)}
        className={`foco-claro flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ${emLinha ? "self-start bg-[var(--ds-surface-2)] text-[var(--ds-texto)]" : "absolute right-3 top-3 z-10 bg-black/60 text-white backdrop-blur"}`}
      >
        <Camera aria-hidden="true" className="size-5" /> {temCapa ? "Trocar capa" : "Adicionar capa"}
      </button>
      <GavetaCapa userId={c.valores.donoId} temCapa={temCapa} aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  );
}

/** Alvo de toque do "Ouça primeiro" (#459): no modo edição, "Trocar" abre a lista das faixas; tocar numa salva e fecha. */
export function TrocarOucaPrimeiro({ faixas, atual }: { faixas: { id: string; title: string }[]; atual: string | null }) {
  const c = use(Contexto);
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  if (!c?.editando || faixas.length === 0) return null;
  const escolher = (id: string) =>
    iniciar(async () => {
      const r = await definirOucaPrimeiro(id);
      if (!r.ok) return setErro(r.erro);
      setErro("");
      setAberto(false);
      router.refresh();
    });
  return (
    <>
      <button
        type="button"
        data-testid="ouca-primeiro-trocar"
        onClick={() => setAberto(true)}
        className="foco-claro self-start rounded-full bg-[var(--ds-surface)] px-4 min-h-11 text-sm font-semibold text-[var(--ds-texto)]"
      >
        Trocar faixa
      </button>
      <PainelInferior aberto={aberto} aoFechar={() => setAberto(false)} titulo="Ouça primeiro">
        <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
          {faixas.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                disabled={pendente}
                aria-pressed={f.id === atual}
                onClick={() => escolher(f.id)}
                data-testid="ouca-primeiro-opcao"
                className="foco-claro flex min-h-14 w-full items-center justify-between gap-3 rounded-xl bg-[var(--ds-surface)] px-4 text-left font-semibold disabled:opacity-60"
              >
                <span className="line-clamp-2 break-words">{f.title}</span>
                {f.id === atual && <Check aria-hidden="true" className="size-5 shrink-0 text-brand" />}
              </button>
            </li>
          ))}
        </ul>
        {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
      </PainelInferior>
    </>
  );
}
