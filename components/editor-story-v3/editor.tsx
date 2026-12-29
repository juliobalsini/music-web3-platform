"use client";

import {
  ArrowUUpLeftIcon as Desfazer,
  ArrowUUpRightIcon as Refazer,
  EyedropperIcon as ContaGotas,
  HighlighterIcon as Destaque,
  ImageSquareIcon as Foto,
  InstagramLogoIcon as Instagram,
  LayoutIcon as Modelos,
  MusicNotesIcon as MusicaIcone,
  PaletteIcon as FundoIcone,
  StickerIcon as Figurinha,
  TextAlignCenterIcon as AlinharCentro,
  TextAlignLeftIcon as AlinharEsq,
  TextAaIcon as Texto,
  XIcon as Fechar,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

import { Capa } from "@/components/capa";
import { usePlayer } from "@/components/player-provider";
import { PainelCompartilharAlvo } from "@/components/story-paineis";
import { Mensagem } from "@/components/ui";
import { useAgora } from "@/components/use-agora";
import { capaGerada } from "@/lib/radio/rules";
import { erroDoBucket } from "@/lib/storage/messages";
import {
  camadaMaxima,
  CENA_INICIAL,
  COR_STORY,
  encaixar,
  ehElemento,
  inicioSugerido,
  limitarPinca,
  limitarPosicao,
  MODELOS,
  POSICAO_CONTAGEM_MODELO,
  proximoEstilo,
  proximoFundo,
  resumoDaCena,
  ROTULO_ESTILO,
  ROTULO_FUNDO,
  sobreLixeira,
  type Cena,
  type EstiloTexto,
  type TextoCena,
  type TipoFigurinha,
  type TipoPinca,
} from "@/lib/stories/cena-v3";
import { ALTURA, LARGURA } from "@/lib/stories/editor";
import { interativoNovo, type Interativo, type TipoInterativo } from "@/lib/stories/interativos";
import { MAX_TEXTO } from "@/lib/stories/rules";

import { capaParaDesenhar, desenharCena, paraPng, paraPublicar } from "./exportar";
import { PainelInterativo } from "./interativo";
import { estiloTexto, FigurinhaVisual, FONTE, NOME_FIGURINHA, Palco, ROTULO_FONTE, type FaixaStory, type Guias, type PropsItem } from "./palco";

type Base = { x: number; y: number; s: number; rot: number };
type Gesto = {
  alvo: string | null;
  inicio: { x: number; y: number };
  base: Base;
  dois: { a: { x: number; y: number }; b: { x: number; y: number }; base: Base } | null;
  moveu: boolean;
  segurou: boolean;
  timer: ReturnType<typeof setTimeout> | null;
  rect: DOMRect;
  encaixe: { cx: boolean; cy: boolean };
  /** Último estado do item no gesto e se o dedo está sobre a lixeira (o estado de tela anda um quadro atrás). */
  ultimo: Base | null;
  sobre: boolean;
  /** Item no DOM, seu transform do React (âncora + giro) e a base no início do gesto (referência do transform pintado). */
  el: HTMLElement | null;
  transform: string;
  ancora: string;
  orig: Base;
};

function vibrar(ms: number) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
}

/** Posição/tamanho/giro de um item (`s` = tamanho próprio de cada tipo). */
function baseDe(c: Cena, alvo: string): Base | null {
  if (alvo === "musica") return c.musica ? { x: c.musica.x, y: c.musica.y, s: c.musica.escala, rot: c.musica.rot } : null;
  if (alvo === "inter") return c.interativo ? { x: (c.interativo.x / LARGURA) * 100, y: (c.interativo.y / ALTURA) * 100, s: c.interativo.escala, rot: (c.interativo.rotacao * 180) / Math.PI } : null;
  const i = Number(alvo.slice(1));
  if (alvo[0] === "t") {
    const t = c.textos[i];
    return t ? { x: t.x, y: t.y, s: t.tam, rot: t.rot ?? 0 } : null;
  }
  const f = c.figurinhas[i];
  return f ? { x: f.x, y: f.y, s: f.tam ?? (ehElemento(f.tipo) ? 14 : 1), rot: f.rot ?? 0 } : null;
}

/** Como a pinça limita o tamanho do item (40–200 % do base; textos pela fonte). */
function tipoPinca(c: Cena, alvo: string): TipoPinca {
  if (alvo[0] === "t") return "texto";
  if (alvo[0] === "f") {
    const f = c.figurinhas[Number(alvo.slice(1))];
    return f && ehElemento(f.tipo) ? "elemento" : "escala";
  }
  return "escala";
}

/** Transform de arrasto/pinça pintado direto no item (#498): sem re-render do React por quadro; o estado só muda ao soltar. */
function pintar(g: Gesto, prox: Base) {
  if (!g.el) return;
  const dx = ((prox.x - g.orig.x) / 100) * g.rect.width;
  const dy = ((prox.y - g.orig.y) / 100) * g.rect.height;
  const fator = g.orig.s > 0 ? prox.s / g.orig.s : 1;
  g.el.style.willChange = "transform";
  g.el.style.transform = `translate(${dx}px, ${dy}px) ${g.ancora} rotate(${prox.rot}deg) scale(${fator})`;
}

/** Devolve o item ao transform do React (cancelamento, ou quando o estado novo não mudou o `transform` dele). */
function despintar(el: HTMLElement | null, transform: string) {
  if (!el || !/^translate\(-?[\d.e+-]+px/.test(el.style.transform)) return;
  el.style.transform = transform;
  el.style.willChange = "";
}

function aplicar(c: Cena, alvo: string, b: Base): Cena {
  const s = limitarPinca(tipoPinca(c, alvo), b.s);
  if (alvo === "musica") return c.musica ? { ...c, musica: { ...c.musica, x: b.x, y: b.y, escala: s, rot: b.rot } } : c;
  if (alvo === "inter")
    return c.interativo ? { ...c, interativo: { ...c.interativo, x: Math.round((b.x / 100) * LARGURA), y: Math.round((b.y / 100) * ALTURA), escala: s, rotacao: (b.rot * Math.PI) / 180 } } : c;
  const i = Number(alvo.slice(1));
  if (alvo[0] === "t") return { ...c, textos: c.textos.map((t, k) => (k === i ? { ...t, x: b.x, y: b.y, tam: s, rot: b.rot } : t)) };
  return { ...c, figurinhas: c.figurinhas.map((f, k) => (k === i ? { ...f, x: b.x, y: b.y, tam: s, rot: b.rot } : f)) };
}

function remover(c: Cena, alvo: string): Cena {
  if (alvo === "musica") return { ...c, musica: null };
  if (alvo === "inter") return { ...c, interativo: null };
  const i = Number(alvo.slice(1));
  return alvo[0] === "t" ? { ...c, textos: c.textos.filter((_, k) => k !== i) } : { ...c, figurinhas: c.figurinhas.filter((_, k) => k !== i) };
}

function paraFrente(c: Cena, alvo: string): Cena {
  const z = camadaMaxima(c) + 10;
  if (alvo === "musica") return c.musica ? { ...c, musica: { ...c.musica, z } } : c;
  if (alvo === "inter") return c;
  const i = Number(alvo.slice(1));
  return alvo[0] === "t" ? { ...c, textos: c.textos.map((t, k) => (k === i ? { ...t, z } : t)) } : { ...c, figurinhas: c.figurinhas.map((f, k) => (k === i ? { ...f, z } : f)) };
}

const botaoVidro =
  "foco-claro flex size-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-[transform,background-color] hover:bg-black/55 duration-[var(--ds-mov-rapido)] active:scale-90 disabled:opacity-40 motion-reduce:transition-none";

/**
 * Editor de stories v3 (#443): começa pela música no canvas; tocar no fundo alterna o fundo e tocar na música alterna o
 * estilo; arrastar com guias magnéticas (vibra ao encaixar), pinça e giro com dois dedos, lixeira embaixo, segurar traz
 * para frente; desfazer/refazer sempre à vista; ferramentas à direita; rodapé com "Instagram" (PNG 9:16) e Publicar.
 */
export function EditorStoryV3({ faixas, faixaInicial = null, teste = false }: { faixas: readonly FaixaStory[]; faixaInicial?: string | null; teste?: boolean }) {
  const router = useRouter();
  const player = usePlayer();
  const [faixa, setFaixa] = useState<FaixaStory | null>(
    () => faixas.find((f) => f.id === faixaInicial) ?? faixas.find((f) => f.id === player.atual?.id) ?? faixas[0] ?? null,
  );
  const [hist, setHist] = useState<{ pilha: Cena[]; i: number }>(() => ({ pilha: [faixa ? CENA_INICIAL : { ...CENA_INICIAL, musica: null }], i: 0 }));
  const [guias, setGuias] = useState<Guias>(null);
  const [lixeira, setLixeira] = useState<"visivel" | "ativa" | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [painel, setPainel] = useState<"figurinhas" | "modelos" | "musica" | null>(null);
  const [painelInter, setPainelInter] = useState<TipoInterativo | null>(null);
  const [foto, setFoto] = useState<HTMLImageElement | null>(null);
  const [capa, setCapa] = useState<{ id: string; img: HTMLImageElement; cores: [string, string] | null } | null>(null);
  const [enviando, setEnviando] = useState<"publicar" | "instagram" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [publicado, setPublicado] = useState<{ id: string; aviso: string } | null>(null);
  const [compartilhar, setCompartilhar] = useState(false);
  const palco = useRef<HTMLDivElement>(null);
  const seletorFoto = useRef<HTMLInputElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const quadro = useRef(0);
  const restaurar = useRef<{ el: HTMLElement; transform: string } | null>(null);

  const salvo = hist.pilha[hist.i]!;
  const cena = salvo;
  useLayoutEffect(() => {
    const r = restaurar.current;
    restaurar.current = null;
    if (r) despintar(r.el, r.transform);
  }, [hist]);
  const agora = useAgora(30_000, cena.interativo?.tipo === "contagem" || painelInter === "contagem");

  // Capa da faixa (cores do gradiente e o desenho do PNG); a foto do aparelho é liberada ao sair.
  useEffect(() => {
    if (!faixa) return;
    let vivoEf = true;
    capaParaDesenhar(faixa)
      .then((c) => vivoEf && setCapa({ id: faixa.id, ...c }))
      .catch(() => undefined);
    return () => {
      vivoEf = false;
    };
  }, [faixa]);

  /** Muda a cena guardando a anterior no Desfazer (até 40 passos). */
  function mudar(f: (c: Cena) => Cena) {
    setHist((h) => {
      const prox = f(h.pilha[h.i]!);
      if (prox === h.pilha[h.i]) return h;
      const pilha = [...h.pilha.slice(0, h.i + 1), prox].slice(-40);
      return { pilha, i: pilha.length - 1 };
    });
  }
  /** Troca a cena atual sem novo passo (digitação). */
  function substituir(f: (c: Cena) => Cena) {
    setHist((h) => ({ ...h, pilha: h.pilha.map((c, k) => (k === h.i ? f(c) : c)) }));
  }

  function concluirTexto() {
    if (editando === null) return;
    const i = editando;
    setEditando(null);
    substituir((c) => (c.textos[i] && !c.textos[i].t.trim() ? { ...c, textos: c.textos.filter((_, k) => k !== i) } : c));
  }

  function novoTexto() {
    const i = salvo.textos.length;
    mudar((c) => ({ ...c, textos: [...c.textos, { t: "", estilo: "forte", x: 50, y: 24, tam: 10, z: camadaMaxima(c) + 1 }] }));
    setEditando(i);
  }

  function tocar(alvo: string | null) {
    if (alvo === null) return mudar((c) => ({ ...c, fundo: proximoFundo(c.fundo, !!foto) }));
    if (alvo === "musica") return mudar((c) => (c.musica ? { ...c, musica: { ...c.musica, estilo: proximoEstilo(c.musica.estilo) } } : c));
    if (alvo === "inter" && salvo.interativo) return setPainelInter(salvo.interativo.tipo);
    if (alvo[0] === "t") {
      mudar((c) => ({ ...c }));
      setEditando(Number(alvo.slice(1)));
    }
  }

  // ————— Gestos (um dedo arrasta; dois escalam e giram; segurar traz para frente) —————

  function pontoPct(g: Gesto, p: { x: number; y: number }) {
    return { x: ((p.x - g.rect.left) / g.rect.width) * 100, y: ((p.y - g.rect.top) / g.rect.height) * 100 };
  }

  function aoPressionar(e: PointerEvent<HTMLDivElement>) {
    if (editando !== null) {
      if ((e.target as Element).closest("textarea")) return;
      concluirTexto();
      return;
    }
    if (e.button !== 0 && e.pointerType === "mouse") return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const g = gesto.current;
    if (!g) {
      const el = (e.target as Element).closest<HTMLElement>("[data-alvo]");
      const alvo = el?.dataset.alvo ?? null;
      const base = alvo ? baseDe(salvo, alvo) : null;
      const transform = el?.style.transform ?? "";
      const b0 = base ?? { x: 0, y: 0, s: 1, rot: 0 };
      const novo: Gesto = {
        alvo: base ? alvo : null,
        inicio: { x: e.clientX, y: e.clientY },
        base: b0,
        dois: null,
        moveu: false,
        segurou: false,
        timer: null,
        rect: e.currentTarget.getBoundingClientRect(),
        encaixe: { cx: false, cy: false },
        ultimo: null,
        sobre: false,
        el: base ? el : null,
        transform,
        ancora: transform.replace(/\s*rotate\([^)]*\)\s*$/, ""),
        orig: b0,
      };
      if (novo.alvo && novo.alvo !== "inter") {
        novo.timer = setTimeout(() => {
          const atual = gesto.current;
          if (!atual || atual.moveu || !atual.alvo) return;
          atual.segurou = true;
          vibrar(15);
          mudar((c) => paraFrente(c, atual.alvo!));
          setAviso("Item trazido para a frente");
        }, 500);
      }
      gesto.current = novo;
      return;
    }
    if (g.alvo && ponteiros.current.size === 2) {
      const [a, b] = [...ponteiros.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      g.dois = { a, b, base: g.ultimo ?? g.base };
      g.moveu = true;
      if (g.timer) clearTimeout(g.timer);
    }
  }

  function aoMover(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || !ponteiros.current.has(e.pointerId)) return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!g.alvo) {
      if (Math.hypot(e.clientX - g.inicio.x, e.clientY - g.inicio.y) > 8) g.moveu = true;
      return;
    }
    const alvo = g.alvo;
    let prox: Base;
    if (g.dois && ponteiros.current.size >= 2) {
      const [a, b] = [...ponteiros.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d0 = Math.hypot(g.dois.b.x - g.dois.a.x, g.dois.b.y - g.dois.a.y);
      const fator = d0 > 0 ? Math.hypot(b.x - a.x, b.y - a.y) / d0 : 1;
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(g.dois.b.y - g.dois.a.y, g.dois.b.x - g.dois.a.x)) * (180 / Math.PI);
      prox = { ...g.dois.base, s: limitarPinca(tipoPinca(salvo, alvo), g.dois.base.s * fator), rot: g.dois.base.rot + ang };
      g.ultimo = prox;
    } else {
      if (!g.moveu && Math.hypot(e.clientX - g.inicio.x, e.clientY - g.inicio.y) < 8) return;
      if (!g.moveu) {
        g.moveu = true;
        if (g.timer) clearTimeout(g.timer);
      }
      const dx = ((e.clientX - g.inicio.x) / g.rect.width) * 100;
      const dy = ((e.clientY - g.inicio.y) / g.rect.height) * 100;
      const enc = encaixar(limitarPosicao(g.base.x + dx), limitarPosicao(g.base.y + dy));
      if ((enc.cx && !g.encaixe.cx) || (enc.cy && !g.encaixe.cy)) vibrar(10);
      g.encaixe = { cx: enc.cx, cy: enc.cy };
      prox = { ...g.base, x: enc.x, y: enc.y };
      const dedo = pontoPct(g, { x: e.clientX, y: e.clientY });
      const sobre = sobreLixeira(dedo.x, dedo.y);
      g.ultimo = prox;
      g.sobre = sobre;
      cancelAnimationFrame(quadro.current);
      quadro.current = requestAnimationFrame(() => {
        pintar(g, prox);
        // Guias e lixeira só re-renderizam quando mudam (o item anda por transform direto).
        setGuias((v) => (v?.cx === enc.cx && v?.cy === enc.cy ? v : { cx: enc.cx, cy: enc.cy }));
        setLixeira((l) => {
          if (sobre && l !== "ativa") vibrar(8);
          return sobre ? "ativa" : "visivel";
        });
      });
      return;
    }
    cancelAnimationFrame(quadro.current);
    quadro.current = requestAnimationFrame(() => pintar(g, prox));
  }

  function aoSoltar(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    ponteiros.current.delete(e.pointerId);
    if (!g) return;
    if (ponteiros.current.size === 1 && g.alvo) {
      // Sobrou um dedo: segue arrastando do ponto atual.
      const [p] = [...ponteiros.current.values()] as [{ x: number; y: number }];
      g.dois = null;
      g.inicio = p;
      g.base = g.ultimo ?? g.base;
      return;
    }
    if (ponteiros.current.size > 0) return;
    if (g.timer) clearTimeout(g.timer);
    cancelAnimationFrame(quadro.current);
    gesto.current = null;
    const final = g.alvo && g.ultimo ? aplicar(salvo, g.alvo, g.ultimo) : null;
    const apagar = g.sobre;
    setGuias(null);
    setLixeira(null);
    if (e.type === "pointercancel") return despintar(g.el, g.transform);
    // Depois do novo estado, o item volta ao transform do React (se o React não o reescreveu).
    if (g.el) restaurar.current = { el: g.el, transform: g.transform };
    if (!g.moveu && !g.segurou) return tocar(g.alvo);
    if (!g.alvo) return;
    if (apagar) {
      mudar((c) => remover(c, g.alvo!));
      setAviso("Item apagado");
    } else if (final) mudar(() => final);
  }

  /** Teclado: Enter faz o mesmo que tocar; setas movem; + e − mudam o tamanho; Delete apaga. */
  const props: PropsItem = (alvo, rotulo) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": rotulo,
    onKeyDown: (e: KeyboardEvent) => {
      const b = baseDe(salvo, alvo);
      if (!b) return;
      const passo = e.shiftKey ? 5 : 1.5;
      const mover: Record<string, Partial<Base>> = {
        ArrowLeft: { x: b.x - passo },
        ArrowRight: { x: b.x + passo },
        ArrowUp: { y: b.y - passo },
        ArrowDown: { y: b.y + passo },
        "+": { s: b.s * 1.1 },
        "=": { s: b.s * 1.1 },
        "-": { s: b.s / 1.1 },
      };
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        tocar(alvo);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        mudar((c) => remover(c, alvo));
        setAviso("Item apagado");
      } else if (mover[e.key]) {
        e.preventDefault();
        mudar((c) => aplicar(c, alvo, { ...b, ...mover[e.key] }));
      }
    },
  });

  // ————— Foto, música, figurinhas, modelos —————

  async function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    // Lida só no aparelho; o endereço temporário é liberado logo após decodificar.
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      setFoto(img);
      mudar((c) => ({ ...c, fundo: "foto" }));
    } catch {
      setErro("Não consegui abrir essa foto.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function escolherFigurinha(tipo: TipoFigurinha | TipoInterativo) {
    setPainel(null);
    if (tipo === "enquete" || tipo === "contagem") return setPainelInter(tipo);
    const i = salvo.figurinhas.length;
    mudar((c) => ({ ...c, figurinhas: [...c.figurinhas, { tipo, x: 50 + [0, -16, 16][c.figurinhas.length % 3]!, y: 20 + (c.figurinhas.length % 4) * 8, tam: ehElemento(tipo) ? 16 : 1, z: camadaMaxima(c) + 1 }] }));
    setAviso(`${NOME_FIGURINHA[tipo]} no story (figurinha ${i + 1})`);
  }

  function escolherModelo(id: string) {
    const m = MODELOS.find((x) => x.id === id);
    setPainel(null);
    if (!m) return;
    const titulo = (faixa?.title ?? "Lançamento").slice(0, 32);
    const contagem: Interativo | null =
      m.id === "contagem" ? { ...interativoNovo({ tipo: "contagem", titulo, alvo: new Date(Date.now() + 7 * 86400_000).toISOString() }), ...POSICAO_CONTAGEM_MODELO } : null;
    mudar(() => ({ ...m.cena, musica: faixa ? m.cena.musica : null, interativo: contagem }));
  }

  function escolherFaixa(f: FaixaStory) {
    setPainel(null);
    setFaixa(f);
    mudar((c) => (c.musica ? c : { ...c, musica: CENA_INICIAL.musica }));
  }

  function fechar() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  // ————— Saída: publicar na radioOn e PNG para o Instagram —————

  async function recursos() {
    const c = faixa && capa?.id === faixa.id ? capa : faixa ? { id: faixa.id, ...(await capaParaDesenhar(faixa)) } : null;
    return { faixa, capa: c?.img ?? null, cores: c?.cores ?? null, foto };
  }

  const linkFaixa = () => (faixa ? `${location.origin}/faixa/${faixa.id}` : location.origin);

  async function instagram() {
    setEnviando("instagram");
    setErro(null);
    try {
      const canvas = await desenharCena(salvo, await recursos(), palco.current, true);
      const arquivo = await paraPng(canvas, `story-radioon${faixa ? `-${faixa.id.slice(0, 8)}` : ""}.png`);
      const link = linkFaixa();
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: faixa ? `${faixa.title} na radioOn` : "radioOn", text: link }).catch(() => undefined);
      } else {
        const url = URL.createObjectURL(arquivo);
        const a = document.createElement("a");
        a.href = url;
        a.download = arquivo.name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        await navigator.clipboard?.writeText(link).catch(() => undefined);
        setAviso("Imagem salva. Link da faixa copiado");
      }
    } catch {
      setErro("Não consegui montar a imagem. Tente de novo.");
    } finally {
      setEnviando(null);
    }
  }

  async function publicar() {
    setEnviando("publicar");
    setErro(null);
    try {
      let arquivo: File;
      try {
        arquivo = await paraPublicar(await desenharCena(salvo, await recursos(), palco.current, false));
      } catch {
        return setErro("Não consegui montar a imagem do story. Tente de novo.");
      }
      if (teste) {
        setPublicado({ id: "teste", aviso: "" });
        return;
      }
      const r = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: resumoDaCena(salvo, MAX_TEXTO),
          trackId: salvo.musica && faixa ? faixa.id : null,
          clipStart: salvo.musica && faixa ? inicioSugerido(faixa.durationSec) : null,
          interativo: salvo.interativo ?? null,
          image: { contentType: arquivo.type, size: arquivo.size },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErro(typeof j.error === "string" ? j.error : "Não foi possível publicar agora.");
      let avisoImg = "";
      if (j.imageUploadUrl) {
        const st = await fetch(j.imageUploadUrl, { method: "PUT", headers: { "Content-Type": j.imageContentType }, body: arquivo })
          .then((x) => x.status)
          .catch(() => 0);
        if (st >= 200 && st < 300) await fetch(`/api/stories/${j.storyId}/imagem`, { method: "POST" });
        else avisoImg = `A imagem não subiu: ${st ? erroDoBucket(st) : "falha de rede ou limite diário."}`;
      }
      setPublicado({ id: j.storyId, aviso: avisoImg });
    } catch {
      setErro("Envio interrompido. Tente de novo.");
    } finally {
      setEnviando(null);
    }
  }

  const texto = editando !== null ? salvo.textos[editando] : undefined;
  const campo =
    editando !== null && texto ? (
      <CampoTexto texto={texto} aoMudar={(t) => substituir((c) => ({ ...c, textos: c.textos.map((x, k) => (k === editando ? { ...x, t: t.slice(0, MAX_TEXTO) } : x)) }))} aoConcluir={concluirTexto} />
    ) : null;
  const pronto = !faixa || capa?.id === faixa.id;

  return (
    <div className="tema-escuro fixed inset-0 z-[60] flex flex-col bg-black text-white" data-testid="editor-story" data-pronto={pronto ? "1" : undefined}>
      <h1 className="sr-only">Novo story</h1>
      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>
      <p aria-live="polite" className="sr-only" data-testid="estado-palco">
        Fundo: {ROTULO_FUNDO[salvo.fundo]}.{salvo.musica ? ` Música: ${ROTULO_ESTILO[salvo.musica.estilo]}.` : ""}
      </p>
      <input ref={seletorFoto} type="file" accept="image/*" className="hidden" tabIndex={-1} aria-hidden="true" onChange={escolherFoto} data-testid="editor-foto-arquivo" />
      <div className="relative mx-auto w-full max-w-[min(100vw,calc((100dvh-4.5rem)*9/16))] flex-none overflow-hidden rounded-b-[1.25rem] sm:mt-2 sm:rounded-[1.25rem]">
        <div
          ref={palco}
          data-testid="editor-palco"
          className="touch-none"
          onPointerDown={aoPressionar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={aoSoltar}
          onContextMenu={(e) => e.preventDefault()}
        >
          <Palco cena={cena} faixa={faixa} foto={foto} cores={capa?.id === faixa?.id ? capa?.cores : null} agora={agora} guias={guias} lixeira={lixeira} editando={editando !== null && campo ? { i: editando, campo } : null} props={props} />
        </div>
        {/* Topo: fechar e desfazer/refazer sempre visíveis. */}
        {!lixeira && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <button type="button" aria-label="Fechar o editor" onClick={fechar} className={`${botaoVidro} pointer-events-auto`}>
              <Fechar className="size-5" aria-hidden="true" />
            </button>
            <div className="pointer-events-auto flex gap-2">
              <button type="button" aria-label="Desfazer" disabled={hist.i === 0} onClick={() => { concluirTexto(); setHist((h) => ({ ...h, i: Math.max(0, h.i - 1) })); }} className={botaoVidro}>
                <Desfazer className="size-5" aria-hidden="true" />
              </button>
              <button type="button" aria-label="Refazer" disabled={hist.i === hist.pilha.length - 1} onClick={() => { concluirTexto(); setHist((h) => ({ ...h, i: Math.min(h.pilha.length - 1, h.i + 1) })); }} className={botaoVidro}>
                <Refazer className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        {/* Ferramentas à direita. */}
        {editando === null && !lixeira && (
          <div className="absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] right-3 flex flex-col gap-2">
            <button type="button" aria-label="Texto" onClick={novoTexto} className={botaoVidro}><Texto className="size-5" aria-hidden="true" /></button>
            <button type="button" aria-label="Figurinhas" onClick={() => setPainel("figurinhas")} className={botaoVidro}><Figurinha className="size-5" aria-hidden="true" /></button>
            <button type="button" aria-label="Modelos" onClick={() => setPainel("modelos")} className={botaoVidro}><Modelos className="size-5" aria-hidden="true" /></button>
            {faixas.length > 0 && <button type="button" aria-label="Música" onClick={() => setPainel("musica")} className={botaoVidro}><MusicaIcone className="size-5" aria-hidden="true" /></button>}
            <button type="button" aria-label="Foto da galeria" onClick={() => seletorFoto.current?.click()} className={botaoVidro}><Foto className="size-5" aria-hidden="true" /></button>
            <button type="button" aria-label={`Trocar o fundo (agora: ${ROTULO_FUNDO[salvo.fundo]})`} onClick={() => tocar(null)} className={botaoVidro}><FundoIcone className="size-5" aria-hidden="true" /></button>
          </div>
        )}
      </div>

      {editando !== null && texto ? (
        <BarraTexto
          texto={texto}
          faixa={faixa}
          aoMudar={(t) => substituir((c) => ({ ...c, textos: c.textos.map((x, k) => (k === editando ? { ...x, ...t } : x)) }))}
          aoConcluir={concluirTexto}
        />
      ) : (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
          <div className="flex items-center gap-3">
            <button type="button" onClick={instagram} disabled={!!enviando} className="foco-claro inline-flex min-h-12 items-center gap-2 rounded-full bg-white/12 px-4 font-semibold hover:bg-white/18 disabled:opacity-60" data-testid="exportar-instagram">
              <Instagram className="size-5" aria-hidden="true" /> {enviando === "instagram" ? "Gerando…" : "Instagram"}
            </button>
            <button type="button" onClick={publicar} disabled={!!enviando} className="foco-claro inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand font-bold text-sobre-destaque disabled:opacity-60">
              {enviando === "publicar" ? "Publicando…" : "Publicar"}
            </button>
          </div>
        </div>
      )}

      {painel === "figurinhas" && <PainelFigurinhas faixa={faixa} aoFechar={() => setPainel(null)} aoEscolher={escolherFigurinha} />}
      {painel === "modelos" && <PainelModelos faixa={faixa} foto={foto} aoFechar={() => setPainel(null)} aoEscolher={escolherModelo} />}
      {painel === "musica" && <PainelMusica faixas={faixas} atual={faixa?.id ?? null} aoFechar={() => setPainel(null)} aoEscolher={escolherFaixa} />}
      {painelInter && (
        <PainelInterativo
          tipo={painelInter}
          atual={salvo.interativo ?? null}
          agora={agora}
          concluir={(i) => {
            mudar((c) => ({ ...c, interativo: i }));
            setPainelInter(null);
          }}
          fechar={() => setPainelInter(null)}
        />
      )}

      {publicado && compartilhar && (
        <PainelCompartilharAlvo
          caminho={`/story/${publicado.id}`}
          texto="Story na radioOn"
          resumo={resumoDaCena(salvo, MAX_TEXTO)}
          cartaoUrl={`/api/stories/${publicado.id}/cartao`}
          arquivo={`story-radioon-${publicado.id}.png`}
          onFechar={() => setCompartilhar(false)}
        />
      )}
      {publicado && !compartilhar && (
        <div role="dialog" aria-modal="true" aria-labelledby="story-publicado" className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-black/75 p-8 text-center backdrop-blur-sm">
          <p id="story-publicado" className="text-2xl font-bold">Story publicado</p>
          {publicado.aviso && <Mensagem>{publicado.aviso}</Mensagem>}
          <button type="button" onClick={() => setCompartilhar(true)} className="foco-claro inline-flex min-h-12 items-center rounded-full bg-brand px-6 font-bold text-sobre-destaque">Compartilhar</button>
          {publicado.id !== "teste" && (
            <Link href={`/story/${publicado.id}`} className="foco-claro min-h-11 px-2 py-2.5 font-semibold text-white underline-offset-4 hover:underline">Ver story</Link>
          )}
          <button
            type="button"
            onClick={() => {
              setPublicado(null);
              setHist({ pilha: [faixa ? CENA_INICIAL : { ...CENA_INICIAL, musica: null }], i: 0 });
            }}
            className="foco-claro min-h-11 px-2 text-white/85 underline underline-offset-4"
          >
            Criar outro
          </button>
        </div>
      )}
    </div>
  );
}

/** O texto em edição, no próprio palco (mesma fonte e tamanho): o teclado abre já com o cursor no story. */
function CampoTexto({ texto, aoMudar, aoConcluir }: { texto: TextoCena; aoMudar: (t: string) => void; aoConcluir: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const estilo = estiloTexto(texto);
  return (
    <textarea
      ref={ref}
      value={texto.t}
      onChange={(e) => aoMudar(e.target.value)}
      onKeyDown={(e) => e.key === "Escape" && aoConcluir()}
      rows={1}
      aria-label="Texto do story"
      placeholder="Escreva…"
      autoCapitalize="sentences"
      autoComplete="off"
      data-testid="campo-texto-story"
      className="block field-sizing-content max-w-[84cqw] min-w-[3ch] resize-none overflow-hidden rounded-[1cqw] border-0 bg-transparent p-0 placeholder:text-white/50 focus:outline-none"
      style={{
        ...estilo,
        caretColor: COR_STORY.ambar,
        ...(texto.destaque ? { background: "#fff", color: texto.cor && texto.cor !== "#ffffff" ? texto.cor : COR_STORY.marinho, padding: "0 1.4cqw" } : {}),
      }}
    />
  );
}

const CORES: { cor: string; nome: string }[] = [
  { cor: "#ffffff", nome: "Branco" },
  { cor: "#e89a3c", nome: "Âmbar" },
  { cor: "#00112a", nome: "Marinho" },
  { cor: "#f4b562", nome: "Âmbar claro" },
  { cor: "#ff6b6b", nome: "Coral" },
];

/** Barra acima do teclado (#443 item 4): 4 estilos de fonte, cor (com conta-gotas da capa), fundo destacado e alinhamento. */
function BarraTexto({ texto, faixa, aoMudar, aoConcluir }: { texto: TextoCena; faixa: FaixaStory | null; aoMudar: (t: Partial<TextoCena>) => void; aoConcluir: () => void }) {
  const doCapa = capaGerada(faixa?.title ?? "radioOn").cor;
  // Botões da barra não tiram o foco do campo (o teclado continua aberto).
  const manter = (e: React.PointerEvent) => e.preventDefault();
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-2 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" data-testid="barra-texto" onPointerDown={manter}>
      <div className="flex items-center gap-2">
        <div role="radiogroup" aria-label="Fonte" className="flex flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {(Object.keys(FONTE) as EstiloTexto[]).map((e) => (
            <button key={e} type="button" role="radio" aria-checked={texto.estilo === e} onClick={() => aoMudar({ estilo: e })} className="foco-claro min-h-11 shrink-0 rounded-full px-3.5 text-sm text-white/85 ring-1 ring-white/20 aria-checked:bg-white aria-checked:text-black aria-checked:ring-0" style={{ ...FONTE[e], lineHeight: 1 }}>
              {ROTULO_FONTE[e]}
            </button>
          ))}
        </div>
        <button type="button" onClick={aoConcluir} className="foco-claro min-h-11 shrink-0 rounded-full px-3 font-semibold text-brand">Pronto</button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Cor da capa (conta-gotas)" onClick={() => aoMudar({ cor: doCapa })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full ring-1 ring-white/25" style={{ background: doCapa }}>
          <ContaGotas className="size-5 text-white drop-shadow" aria-hidden="true" />
        </button>
        <div role="radiogroup" aria-label="Cor do texto" className="flex flex-1 gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {CORES.map((c) => (
            <button key={c.cor} type="button" role="radio" aria-checked={(texto.cor ?? "#ffffff") === c.cor} aria-label={c.nome} onClick={() => aoMudar({ cor: c.cor })} className="foco-claro group flex size-11 shrink-0 items-center justify-center rounded-full">
              <span className="size-7 rounded-full ring-2 ring-white/30 group-aria-checked:ring-white" style={{ background: c.cor }} />
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={!!texto.destaque} aria-label="Fundo destacado" onClick={() => aoMudar({ destaque: !texto.destaque })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full text-white aria-pressed:bg-white aria-pressed:text-black">
          <Destaque className="size-5" aria-hidden="true" />
        </button>
        <button type="button" aria-label={texto.alinhar === "esq" ? "Centralizar" : "Alinhar à esquerda"} onClick={() => aoMudar({ alinhar: texto.alinhar === "esq" ? "centro" : "esq", x: texto.alinhar === "esq" ? 50 : 8 })} className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full text-white">
          {texto.alinhar === "esq" ? <AlinharEsq className="size-5" aria-hidden="true" /> : <AlinharCentro className="size-5" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  useEffect(() => {
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aoFechar]);
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-[70] flex items-end bg-black/45 backdrop-blur-[2px]" onClick={aoFechar}>
      <div className="ds-subir mx-auto flex max-h-[72dvh] w-full max-w-md flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-[1.5rem] bg-[#0b0f17]/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] ring-1 ring-white/10 backdrop-blur-xl" onClick={(e) => e.stopPropagation()}>
        <span aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-white/25" />
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">{titulo}</h2>
          <button type="button" aria-label="Fechar" onClick={aoFechar} className="foco-claro -mr-2 flex size-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10">
            <Fechar className="size-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const MARCA: (TipoFigurinha | TipoInterativo)[] = ["ouca", "selo", "novo", "aoVivo", "contagem", "enquete", "link"];
const ELEMENTOS_LISTA: TipoFigurinha[] = ["fone", "microfone", "vinil", "onda", "palheta", "cassete"];
const NOME_INTER: Record<TipoInterativo, string> = { contagem: "Contagem regressiva", enquete: "Enquete" };

function AmostraInterativo({ tipo }: { tipo: TipoInterativo }) {
  return (
    <span className="flex flex-col items-start gap-1 rounded-xl bg-white/10 px-3 py-2 text-left text-xs font-semibold text-white">
      {tipo === "enquete" ? (
        <>
          <span>Enquete</span>
          <span className="w-20 rounded-md bg-white/15 px-2 py-0.5 font-normal">Opção 1</span>
          <span className="w-20 rounded-md bg-white/15 px-2 py-0.5 font-normal">Opção 2</span>
        </>
      ) : (
        <>
          <span>Contagem</span>
          <span className="font-mono text-base tabular-nums text-brand">03 · 12 · 45</span>
        </>
      )}
    </span>
  );
}

/** Figurinhas em 2 linhas roláveis: Marca e Elementos de música. */
function PainelFigurinhas({ faixa, aoFechar, aoEscolher }: { faixa: FaixaStory | null; aoFechar: () => void; aoEscolher: (t: TipoFigurinha | TipoInterativo) => void }) {
  const base = faixa ?? { id: "", title: "radioOn", artistName: "", hasCover: false };
  const linha = (titulo: string, tipos: (TipoFigurinha | TipoInterativo)[], elemento: boolean) => (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-white/70">{titulo}</h3>
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {tipos.map((t) => {
          const nome = t === "enquete" || t === "contagem" ? NOME_INTER[t] : NOME_FIGURINHA[t];
          return (
            <li key={t} className="shrink-0 snap-start">
              <button type="button" onClick={() => aoEscolher(t)} aria-label={nome} className={`foco-claro relative flex h-24 items-center justify-center overflow-hidden rounded-2xl bg-white/6 ring-1 ring-white/8 hover:bg-white/10 ${elemento ? "w-22" : "w-36"}`}>
                {t === "enquete" || t === "contagem" ? (
                  <AmostraInterativo tipo={t} />
                ) : elemento ? (
                  <span className="block size-14" aria-hidden="true" style={{ containerType: "inline-size" }}><FigurinhaVisual tipo={t} faixa={base} /></span>
                ) : (
                  // Palco virtual de 360 px reduzido à metade: a figurinha fica na mesma proporção do canvas.
                  <span aria-hidden="true" className="absolute top-1/2 left-1/2 flex w-[360px] -translate-1/2 scale-50 justify-center" style={{ containerType: "inline-size" }}>
                    <FigurinhaVisual tipo={t} faixa={base} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <Folha titulo="Figurinhas" aoFechar={aoFechar}>
      {linha("Marca", MARCA, false)}
      {linha("Elementos de música", ELEMENTOS_LISTA, true)}
    </Folha>
  );
}

function PainelModelos({ faixa, foto, aoFechar, aoEscolher }: { faixa: FaixaStory | null; foto: HTMLImageElement | null; aoFechar: () => void; aoEscolher: (id: string) => void }) {
  return (
    <Folha titulo="Modelos" aoFechar={aoFechar}>
      <ul className="grid grid-cols-3 gap-2.5" data-testid="modelos">
        {MODELOS.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => aoEscolher(m.id)} aria-label={`Modelo ${m.nome}`} className="foco-claro flex w-full flex-col gap-1.5 rounded-xl text-left">
              <span aria-hidden="true" className="pointer-events-none block overflow-hidden rounded-xl ring-1 ring-white/10">
                <Palco cena={m.cena} faixa={faixa} foto={foto} fotoExemplo />
              </span>
              <span className="truncate text-xs font-semibold text-white/85">{m.nome}</span>
            </button>
          </li>
        ))}
      </ul>
    </Folha>
  );
}

function PainelMusica({ faixas, atual, aoFechar, aoEscolher }: { faixas: readonly FaixaStory[]; atual: string | null; aoFechar: () => void; aoEscolher: (f: FaixaStory) => void }) {
  return (
    <Folha titulo="Música" aoFechar={aoFechar}>
      <ul className="flex flex-col gap-1">
        {faixas.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => aoEscolher(f)} aria-current={f.id === atual ? "true" : undefined} className="foco-claro flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-white/8 aria-[current=true]:bg-white/10">
              <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-11" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{f.title}</span>
                <span className="block truncate text-sm text-white/70">{f.artistName}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Folha>
  );
}
