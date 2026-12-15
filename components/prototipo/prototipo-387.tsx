"use client";

import {
  ArrowUUpLeftIcon,
  CheckIcon,
  CompassIcon,
  BooksIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  MusicNotesIcon,
  PlusSquareIcon,
  StickerIcon,
  TextAaIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TrashIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { Compass, Home, Library, Search, SquarePlus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";

import {
  CartaoMusica,
  FigurinhaAoVivo,
  FigurinhaContagem,
  FigurinhaEnquete,
  FigurinhaNovoSingle,
  FigurinhaObjeto,
  FigurinhaOucaNaRadioOn,
  FigurinhaTocandoAgora,
  OBJETOS,
  type IdObjeto,
  type TamanhoCartao,
  type Variante,
} from "@/components/figurinhas/pacote";
import { botao } from "@/components/ui";
import { MAPA_ICONES } from "@/lib/icones/mapa-phosphor";
import { CORES_TEXTO, cssDoFundo, FUNDOS, gestoDoisDedos, type Alinhamento } from "@/lib/stories/editor";

/**
 * Checkpoint de design da #387 (fora de produção): editor de stories v2 (texto direto na tela, gestos, lixeira,
 * desfazer), pacote de figurinhas radioOn, cartão de música em 3 tamanhos e o mapa de ícones lucide → Phosphor.
 * Dados fictícios; nada é gravado nem publicado.
 */

export type Tela387 = "editor" | "texto" | "figurinhas" | "composicao" | "musica" | "pacote" | "icones";
export type Params387 = { tela: Tela387 | null; arrastando: boolean; tamanho: TamanhoCartao };

const FAIXA = { titulo: "Noite em Santa Teresa", artista: "Lia Monteverde" };
const RESTANTE = { dias: 3, horas: 14, min: 27 };
const ENQUETE = { pergunta: "Qual vai ser o próximo?", opcoes: ["Versão acústica", "Remix"] as [string, string] };

type EstiloTexto = "classica" | "forte" | "maquina" | "marca";
const ESTILOS: readonly { id: EstiloTexto; nome: string; classe: string }[] = [
  { id: "classica", nome: "Clássica", classe: "font-semibold" },
  { id: "forte", nome: "Forte", classe: "font-black uppercase tracking-tight" },
  { id: "maquina", nome: "Máquina", classe: "font-mono font-medium" },
  { id: "marca", nome: "Marca-texto", classe: "font-bold" },
];
const ALINHAR: Record<Alinhamento, { prox: Alinhamento; Icone: Icon; nome: string }> = {
  center: { prox: "left", Icone: TextAlignCenterIcon, nome: "centralizado" },
  left: { prox: "right", Icone: TextAlignLeftIcon, nome: "à esquerda" },
  right: { prox: "center", Icone: TextAlignRightIcon, nome: "à direita" },
};

type Tipo = "texto" | "objeto" | "tocando" | "novo" | "aovivo" | "ouca" | "contagem" | "enquete" | "musica";
type El = {
  id: string;
  tipo: Tipo;
  x: number;
  y: number;
  escala: number;
  /** Radianos. */
  rot: number;
  variante?: Variante;
  objeto?: IdObjeto;
  tamanho?: TamanhoCartao;
  texto?: string;
  estilo?: EstiloTexto;
  cor?: string;
  alinhamento?: Alinhamento;
  corpo?: number;
};
type Rascunho = Required<Pick<El, "texto" | "estilo" | "cor" | "alinhamento" | "corpo">> & { id: string | null };

/** Largura de cada figurinha em % da largura do palco (o SVG escala junto, do celular ao desktop). */
const LARGURA: Record<Exclude<Tipo, "texto">, number> = { objeto: 20, tocando: 78, novo: 60, aovivo: 36, ouca: 62, contagem: 74, enquete: 74, musica: 80 };
const LARGURA_MUSICA: Record<TamanhoCartao, number> = { pequeno: 64, medio: 80, grande: 62 };
const NOME_TIPO: Record<Tipo, string> = { texto: "Texto", objeto: "Figurinha", tocando: "Tocando agora", novo: "Novo single", aovivo: "Ao vivo", ouca: "Ouça na radioOn", contagem: "Contagem regressiva", enquete: "Enquete", musica: "Música" };
const PROXIMA: Record<Variante, Variante> = { escuro: "claro", claro: "ambar", ambar: "escuro" };
const LIXEIRA = 0.86;

let seq = 0;
const novoId = () => `e${++seq}`;

const COMPOSICAO: El[] = [
  { id: "t1", tipo: "texto", x: 0.45, y: 0.17, escala: 1, rot: 0, texto: "primeiro single\nsai sexta", estilo: "forte", cor: "#ffffff", alinhamento: "center", corpo: 1.1 },
  { id: "f1", tipo: "novo", x: 0.34, y: 0.33, escala: 1, rot: -0.1, variante: "ambar" },
  { id: "f2", tipo: "objeto", objeto: "vinil", x: 0.74, y: 0.33, escala: 1, rot: 0.14, variante: "escuro" },
  { id: "f3", tipo: "contagem", x: 0.5, y: 0.5, escala: 1, rot: 0, variante: "escuro" },
  { id: "f4", tipo: "musica", tamanho: "medio", x: 0.5, y: 0.73, escala: 1, rot: 0, variante: "claro" },
];

export function Prototipo387({ inicial }: { inicial: Params387 }) {
  if (inicial.tela === "pacote") return <Pacote />;
  if (inicial.tela === "icones") return <Icones />;
  if (inicial.tela) return <Editor387 inicial={inicial} />;
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold">Protótipos da #387</h1>
      <ul className="flex flex-col gap-2">
        {[
          ["?tela=editor", "Editor de story"],
          ["?tela=texto", "Texto direto na tela"],
          ["?tela=figurinhas", "Figurinhas"],
          ["?tela=composicao", "Story montado"],
          ["?tela=musica", "Música no story"],
          ["?tela=pacote", "Pacote radioOn"],
          ["?tela=icones", "Ícones Phosphor"],
        ].map(([href, nome]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-11 items-center rounded-lg bg-[var(--ds-surface)] px-4 font-semibold">
              {nome}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

/* ---------------------------------------------------------------- editor ---------------------------------------------------------------- */

function estadoInicial(p: Params387): { els: El[]; modo: "livre" | "texto" | "figurinhas" | "musica"; rascunho: Rascunho | null } {
  const vazio: Rascunho = { id: null, texto: "", estilo: "classica", cor: "#ffffff", alinhamento: "center", corpo: 1 };
  switch (p.tela) {
    case "texto":
      return { els: [], modo: "texto", rascunho: { ...vazio, texto: "ouvindo no repeat", estilo: "forte" } };
    case "figurinhas":
      return { els: [], modo: "figurinhas", rascunho: null };
    case "composicao":
      return { els: COMPOSICAO, modo: "livre", rascunho: null };
    case "musica":
      return { els: [{ id: "m1", tipo: "musica", tamanho: p.tamanho, x: 0.5, y: 0.5, escala: 1, rot: 0, variante: "escuro" }], modo: "musica", rascunho: null };
    default:
      return { els: [], modo: "livre", rascunho: null };
  }
}

type Gesto = {
  id: string;
  no: HTMLElement;
  palco: DOMRect;
  base: El;
  atual: El;
  inicio: Map<number, { x: number; y: number }>;
  pontos: Map<number, { x: number; y: number }>;
  moveu: boolean;
};

function transformar(no: HTMLElement, e: El) {
  no.style.left = `${e.x * 100}%`;
  no.style.top = `${e.y * 100}%`;
  no.style.transform = `translate(-50%, -50%) rotate(${e.rot}rad) scale(${e.escala})`;
}

function Editor387({ inicial }: { inicial: Params387 }) {
  const [estado] = useState(() => estadoInicial(inicial));
  const [els, setEls] = useState<El[]>(estado.els);
  const [historico, setHistorico] = useState<El[][]>([]);
  const [modo, setModo] = useState(estado.modo);
  const [rascunho, setRascunho] = useState<Rascunho | null>(estado.rascunho);
  const [arrastando, setArrastando] = useState(inicial.arrastando);
  const palcoRef = useRef<HTMLDivElement>(null);
  const lixeiraRef = useRef<HTMLDivElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const fundo = FUNDOS.find((f) => f.id === "por-do-sol")!;

  function mudar(proximos: El[]) {
    setHistorico((h) => [...h.slice(-29), els]);
    setEls(proximos);
  }
  function desfazer() {
    const anterior = historico.at(-1);
    if (!anterior) return;
    setHistorico((h) => h.slice(0, -1));
    setEls(anterior);
  }
  function adicionar(e: Omit<El, "id" | "x" | "y" | "escala" | "rot">) {
    mudar([...els, { id: novoId(), x: 0.5, y: 0.45, escala: 1, rot: (Math.random() - 0.5) * 0.12, ...e }]);
    setModo("livre");
  }

  function abrirTexto(el?: El) {
    setRascunho(
      el
        ? { id: el.id, texto: el.texto ?? "", estilo: el.estilo ?? "classica", cor: el.cor ?? "#ffffff", alinhamento: el.alinhamento ?? "center", corpo: el.corpo ?? 1 }
        : { id: null, texto: "", estilo: "classica", cor: "#ffffff", alinhamento: "center", corpo: 1 },
    );
    setModo("texto");
  }
  function concluirTexto() {
    const r = rascunho;
    setModo("livre");
    setRascunho(null);
    if (!r) return;
    const texto = r.texto.trim();
    const { id, ...campos } = r;
    if (id) mudar(texto ? els.map((e) => (e.id === id ? { ...e, ...campos, texto } : e)) : els.filter((e) => e.id !== id));
    else if (texto) mudar([...els, { id: novoId(), tipo: "texto", x: 0.5, y: 0.4, escala: 1, rot: 0, ...campos, texto }]);
  }

  // Gestos: o movimento escreve direto no estilo do nó (sem re-render por quadro); o estado só muda ao soltar.
  function rebasear(g: Gesto) {
    g.base = g.atual;
    g.inicio = new Map(g.pontos);
  }
  function aoPressionar(ev: React.PointerEvent<HTMLElement>, el: El) {
    if (modo !== "livre") return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const p = { x: ev.clientX, y: ev.clientY };
    const g = gesto.current;
    if (g && g.id === el.id) {
      g.pontos.set(ev.pointerId, p);
      rebasear(g);
      return;
    }
    gesto.current = { id: el.id, no: ev.currentTarget, palco: palcoRef.current!.getBoundingClientRect(), base: el, atual: el, inicio: new Map([[ev.pointerId, p]]), pontos: new Map([[ev.pointerId, p]]), moveu: false };
  }
  function aoMover(ev: React.PointerEvent<HTMLElement>) {
    const g = gesto.current;
    if (!g || !g.pontos.has(ev.pointerId)) return;
    g.pontos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const ids = [...g.pontos.keys()];
    const centro = (m: Map<number, { x: number; y: number }>) => {
      const v = ids.map((i) => m.get(i)!);
      return { x: v.reduce((s, p) => s + p.x, 0) / v.length, y: v.reduce((s, p) => s + p.y, 0) / v.length };
    };
    const c0 = centro(g.inicio);
    const c1 = centro(g.pontos);
    let { escala, rot } = g.base;
    if (ids.length >= 2) {
      const [a, b] = ids;
      const r = gestoDoisDedos([g.inicio.get(a)!, g.inicio.get(b)!], [g.pontos.get(a)!, g.pontos.get(b)!], { escala: g.base.escala, rotacao: g.base.rot });
      escala = r.escala;
      rot = r.rotacao;
    }
    if (!g.moveu && Math.hypot(c1.x - c0.x, c1.y - c0.y) < 4 && ids.length < 2) return;
    if (!g.moveu) {
      g.moveu = true;
      g.no.style.willChange = "transform";
      setArrastando(true);
    }
    g.atual = { ...g.base, x: g.base.x + (c1.x - c0.x) / g.palco.width, y: g.base.y + (c1.y - c0.y) / g.palco.height, escala, rot };
    transformar(g.no, g.atual);
    const sobre = (ev.clientY - g.palco.top) / g.palco.height >= LIXEIRA;
    if (lixeiraRef.current) lixeiraRef.current.dataset.sobre = String(sobre);
    g.no.style.opacity = sobre ? "0.5" : "";
  }
  function aoSoltar(ev: React.PointerEvent<HTMLElement>, el: El) {
    const g = gesto.current;
    if (!g || !g.pontos.has(ev.pointerId)) return;
    g.pontos.delete(ev.pointerId);
    if (g.pontos.size > 0) {
      rebasear(g);
      return;
    }
    gesto.current = null;
    g.no.style.willChange = "";
    g.no.style.opacity = "";
    setArrastando(false);
    if (!g.moveu) {
      // Toque: texto volta à digitação; figurinha alterna a cor.
      if (el.tipo === "texto") abrirTexto(el);
      else if (el.tipo !== "aovivo") mudar(els.map((e) => (e.id === el.id ? { ...e, variante: PROXIMA[e.variante ?? "escuro"] } : e)));
      return;
    }
    const naLixeira = (ev.clientY - g.palco.top) / g.palco.height >= LIXEIRA;
    mudar(naLixeira ? els.filter((e) => e.id !== el.id) : els.map((e) => (e.id === el.id ? g.atual : e)));
  }

  // Alternativa de teclado ao gesto: setas movem, +/− escalam, [ ] giram, Enter edita/alterna a cor, Delete apaga.
  function teclaNoItem(ev: React.KeyboardEvent<HTMLElement>, el: El) {
    const passo = ev.shiftKey ? 0.05 : 0.01;
    const m: Partial<El> | null =
      ev.key === "ArrowLeft" ? { x: el.x - passo } :
      ev.key === "ArrowRight" ? { x: el.x + passo } :
      ev.key === "ArrowUp" ? { y: el.y - passo } :
      ev.key === "ArrowDown" ? { y: el.y + passo } :
      ev.key === "+" || ev.key === "=" ? { escala: Math.min(4, el.escala * 1.1) } :
      ev.key === "-" ? { escala: Math.max(0.4, el.escala / 1.1) } :
      ev.key === "[" ? { rot: el.rot - 0.08 } :
      ev.key === "]" ? { rot: el.rot + 0.08 } : null;
    if (m) {
      ev.preventDefault();
      mudar(els.map((e) => (e.id === el.id ? { ...e, ...m } : e)));
    } else if (ev.key === "Delete" || ev.key === "Backspace") {
      ev.preventDefault();
      mudar(els.filter((e) => e.id !== el.id));
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (el.tipo === "texto") abrirTexto(el);
      else if (el.tipo !== "aovivo") mudar(els.map((e) => (e.id === el.id ? { ...e, variante: PROXIMA[e.variante ?? "escuro"] } : e)));
    }
  }

  const musica = els.find((e) => e.tipo === "musica");
  const ferramentas: { nome: string; Icone: Icon; acao: () => void; desligado?: boolean }[] = [
    { nome: "Texto", Icone: TextAaIcon, acao: () => abrirTexto() },
    { nome: "Figurinhas", Icone: StickerIcon, acao: () => setModo("figurinhas") },
    {
      nome: "Música",
      Icone: MusicNotesIcon,
      acao: () => {
        if (!musica) mudar([...els, { id: novoId(), tipo: "musica", tamanho: "medio", x: 0.5, y: 0.72, escala: 1, rot: 0, variante: "escuro" }]);
        setModo("musica");
      },
    },
    { nome: "Desfazer", Icone: ArrowUUpLeftIcon, acao: desfazer, desligado: historico.length === 0 },
  ];

  return (
    <main className="fixed inset-0 z-[60] flex flex-col items-center bg-[var(--ds-bg)] text-[var(--ds-texto)] md:justify-center md:gap-4 md:py-6">
      <h1 className="sr-only">Novo story</h1>
      <div
        ref={palcoRef}
        data-testid="palco"
        style={{ background: cssDoFundo(fundo), containerType: "size" } as CSSProperties}
        className="relative aspect-[9/16] max-h-[calc(100dvh-76px)] w-full max-w-[calc((100dvh-76px)*9/16)] touch-none overflow-hidden select-none md:max-h-[calc(100dvh-140px)] md:max-w-[calc((100dvh-140px)*9/16)] md:rounded-2xl"
      >
        {els.map((el) =>
          rascunho?.id === el.id ? null : (
            <div
              key={el.id}
              data-testid={`el-${el.tipo}`}
              role="button"
              tabIndex={modo === "livre" ? 0 : -1}
              aria-label={`${el.tipo === "texto" ? `Texto: ${el.texto}` : NOME_TIPO[el.tipo]}. Setas movem, + e − mudam o tamanho, Delete apaga`}
              onKeyDown={(e) => teclaNoItem(e, el)}
              onPointerDown={(e) => aoPressionar(e, el)}
              onPointerMove={aoMover}
              onPointerUp={(e) => aoSoltar(e, el)}
              onPointerCancel={(e) => aoSoltar(e, el)}
              style={{ left: `${el.x * 100}%`, top: `${el.y * 100}%`, transform: `translate(-50%, -50%) rotate(${el.rot}rad) scale(${el.escala})` }}
              className={`absolute touch-none rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${modo === "livre" ? "cursor-grab active:cursor-grabbing" : ""}`}
            >
              <Elemento el={el} />
            </div>
          ),
        )}

        {/* Barra do topo e ferramentas: somem durante o gesto para a tela ficar livre. */}
        <div className={`absolute inset-x-0 top-0 flex items-start justify-between p-3 transition-opacity duration-150 ${arrastando || modo !== "livre" ? "pointer-events-none opacity-0" : ""}`}>
          <BotaoPalco nome="Fechar" Icone={XIcon} />
          <ul className="flex flex-col gap-2" aria-label="Ferramentas">
            {ferramentas.map((f) => (
              <li key={f.nome}>
                <BotaoPalco nome={f.nome} Icone={f.Icone} aoTocar={f.acao} desligado={f.desligado} />
              </li>
            ))}
          </ul>
        </div>

        {arrastando ? (
          <div
            ref={lixeiraRef}
            data-testid="lixeira"
            data-sobre={inicial.arrastando ? "true" : "false"}
            className="absolute bottom-[4%] left-1/2 grid size-14 -translate-x-1/2 place-items-center rounded-full border-2 border-white/80 bg-black/45 text-white transition-[transform,background-color] duration-150 data-[sobre=true]:scale-125 data-[sobre=true]:border-transparent data-[sobre=true]:bg-[var(--ds-erro)]"
          >
            <TrashIcon size={26} weight="bold" aria-hidden="true" />
            <span className="sr-only">Solte aqui para apagar</span>
          </div>
        ) : null}

        {modo === "texto" && rascunho ? <ModoTexto rascunho={rascunho} mudar={setRascunho} concluir={concluirTexto} /> : null}
        {modo === "figurinhas" ? <Gaveta fechar={() => setModo("livre")} escolher={adicionar} /> : null}
      </div>

      {modo === "musica" && musica ? (
        <PainelMusica
          tamanho={musica.tamanho ?? "medio"}
          mudarTamanho={(t) => setEls(els.map((e) => (e.id === musica.id ? { ...e, tamanho: t } : e)))}
          concluir={() => setModo("livre")}
        />
      ) : (
        <div className={`flex h-[76px] w-full max-w-[calc((100dvh-76px)*9/16)] items-center gap-3 px-4 md:h-auto md:max-w-[calc((100dvh-140px)*9/16)] md:px-0 ${arrastando ? "invisible" : ""}`}>
          <p className="min-w-0 flex-1 truncate text-sm text-[var(--ds-texto-2)]">Para seus seguidores · 24 h</p>
          <button type="button" className={`${botao} min-w-32`}>
            Publicar
          </button>
        </div>
      )}
    </main>
  );
}

function BotaoPalco({ nome, Icone, aoTocar, desligado }: { nome: string; Icone: Icon; aoTocar?: () => void; desligado?: boolean }) {
  return (
    <button
      type="button"
      aria-label={nome}
      title={nome}
      onClick={aoTocar}
      disabled={desligado}
      className="grid size-11 place-items-center rounded-full bg-black/40 text-white transition-[transform,opacity,background-color] duration-150 hover:bg-black/60 active:scale-90 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <Icone size={24} weight="bold" aria-hidden="true" />
    </button>
  );
}

function classeTexto(estilo: EstiloTexto) {
  return ESTILOS.find((e) => e.id === estilo)?.classe ?? "";
}
/** Marca-texto: fundo na cor escolhida e letra que contrasta; nos demais, a letra leva a cor e uma sombra curta. */
function estiloTexto(r: Pick<El, "estilo" | "cor" | "alinhamento" | "corpo">): CSSProperties {
  const cor = r.cor ?? "#ffffff";
  const claro = ["#ffffff", "#f4b562", "#e89a3c", "#4cd9a0", "#ff8fb1", "#5aa9ff"].includes(cor);
  const base: CSSProperties = { fontSize: `calc(7.5cqw * ${r.corpo ?? 1})`, lineHeight: 1.18, textAlign: r.alinhamento ?? "center" };
  if (r.estilo === "marca") return { ...base, color: claro ? "#00112a" : "#ffffff", background: cor, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "0.06em 0.3em", borderRadius: "0.2em" };
  return { ...base, color: cor, textShadow: claro ? "0 1px 8px rgba(0,0,0,0.28)" : "none" };
}

function Elemento({ el }: { el: El }) {
  if (el.tipo === "texto") {
    return (
      <p className={`max-w-[86cqw] whitespace-pre-wrap ${classeTexto(el.estilo ?? "classica")}`} style={{ width: "max-content", textAlign: el.alinhamento }}>
        <span style={estiloTexto(el)}>{el.texto}</span>
      </p>
    );
  }
  const largura = el.tipo === "musica" ? LARGURA_MUSICA[el.tamanho ?? "medio"] : LARGURA[el.tipo];
  const props = { variante: el.variante, style: { width: `${largura}cqw`, height: "auto", display: "block", filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.22))" } };
  switch (el.tipo) {
    case "objeto":
      return <FigurinhaObjeto id={el.objeto ?? "vinil"} rotulo={OBJETOS.find((o) => o.id === el.objeto)?.nome} {...props} />;
    case "tocando":
      return <FigurinhaTocandoAgora faixa={FAIXA} {...props} />;
    case "novo":
      return <FigurinhaNovoSingle {...props} />;
    case "aovivo":
      return <FigurinhaAoVivo {...props} />;
    case "ouca":
      return <FigurinhaOucaNaRadioOn {...props} />;
    case "contagem":
      return <FigurinhaContagem titulo={FAIXA.titulo} restante={RESTANTE} {...props} />;
    case "enquete":
      return <FigurinhaEnquete pergunta={ENQUETE.pergunta} opcoes={ENQUETE.opcoes} {...props} />;
    case "musica":
      return <CartaoMusica faixa={FAIXA} tamanho={el.tamanho ?? "medio"} {...props} />;
  }
}

/** Texto: digitação direto sobre a tela (teclado e cursor no palco), sem formulário. Tocar fora conclui. */
function ModoTexto({ rascunho, mudar, concluir }: { rascunho: Rascunho; mudar: (r: Rascunho) => void; concluir: () => void }) {
  const alinhar = ALINHAR[rascunho.alinhamento];
  return (
    <div
      role="group"
      aria-label="Editar texto"
      className="absolute inset-0 flex flex-col bg-black/50"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) concluir();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") concluir();
      }}
    >
      <div className="flex items-center justify-between gap-2 p-3">
        <BotaoPalco nome={`Alinhamento: ${alinhar.nome}`} Icone={alinhar.Icone} aoTocar={() => mudar({ ...rascunho, alinhamento: alinhar.prox })} />
        <button type="button" onClick={concluir} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-black hover:bg-white/85">
          <CheckIcon size={18} weight="bold" aria-hidden="true" />
          Concluir
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4" onPointerDown={(e) => e.target === e.currentTarget && concluir()}>
        <input
          type="range"
          min={0.6}
          max={1.8}
          step={0.05}
          value={rascunho.corpo}
          onChange={(e) => mudar({ ...rascunho, corpo: Number(e.target.value) })}
          aria-label="Tamanho do texto"
          className="absolute top-1/2 left-2 h-44 w-6 -translate-y-1/2 accent-white [direction:rtl] [writing-mode:vertical-lr]"
        />
        <textarea
          autoFocus
          aria-label="Texto do story"
          rows={1}
          maxLength={200}
          value={rascunho.texto}
          onChange={(e) => mudar({ ...rascunho, texto: e.target.value })}
          placeholder=""
          style={estiloTexto(rascunho)}
          className={`max-w-[84cqw] min-w-[2ch] resize-none overflow-hidden bg-transparent caret-[var(--ds-destaque)] outline-none focus:outline-none focus-visible:outline-none [field-sizing:content] ${classeTexto(rascunho.estilo)}`}
        />
      </div>
      <div className="flex flex-col gap-2 pb-3">
        <div role="radiogroup" aria-label="Estilo da letra" className="flex gap-2 overflow-x-auto px-3 [scrollbar-width:none]">
          {ESTILOS.map((s) => {
            const ativo = s.id === rascunho.estilo;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={ativo}
                onClick={() => mudar({ ...rascunho, estilo: s.id })}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${s.classe} ${ativo ? "border-white bg-white text-black" : "border-white/45 bg-black/30 text-white"}`}
              >
                {s.nome}
              </button>
            );
          })}
        </div>
        <div role="radiogroup" aria-label="Cor da letra" className="flex gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
          {CORES_TEXTO.map((c) => {
            const ativo = c.cor === rascunho.cor;
            return (
              <button key={c.cor} type="button" role="radio" aria-checked={ativo} aria-label={c.nome} onClick={() => mudar({ ...rascunho, cor: c.cor })} className="grid size-11 shrink-0 place-items-center">
                <span style={{ background: c.cor }} className={`block rounded-full border-2 border-white transition-[width,height] duration-150 ${ativo ? "size-8" : "size-6"}`} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ItemGaveta({ nome, children, aoTocar, larga }: { nome: string; children: ReactNode; aoTocar: () => void; larga?: boolean }) {
  return (
    <li className={larga ? "col-span-2" : ""}>
      <button type="button" aria-label={nome} onClick={aoTocar} className="grid w-full place-items-center rounded-xl p-1.5 transition-[transform,background-color] duration-150 hover:bg-[var(--ds-surface)] active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--ds-destaque)]">
        {children}
      </button>
    </li>
  );
}

function GrupoGaveta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="px-1 text-sm font-semibold text-[var(--ds-texto-2)]">{titulo}</h3>
      <ul className="grid grid-cols-4 gap-1">{children}</ul>
    </section>
  );
}

/** Gaveta de figurinhas: o pacote radioOn em quatro grupos. Tocar adiciona ao centro do palco. */
function Gaveta({ fechar, escolher }: { fechar: () => void; escolher: (e: Omit<El, "id" | "x" | "y" | "escala" | "rot">) => void }) {
  const grande = { width: "100%", height: "auto", display: "block" } as const;
  return (
    <div className="absolute inset-0 flex flex-col justify-end bg-black/45" onPointerDown={(e) => e.target === e.currentTarget && fechar()}>
      <div role="dialog" aria-label="Figurinhas" className="flex max-h-[78%] flex-col rounded-t-3xl bg-[var(--ds-bg-2)] text-[var(--ds-texto)]">
        <div className="flex items-center justify-between px-4 pt-2 pb-1">
          <span aria-hidden="true" className="absolute left-1/2 mt-[-2px] h-1 w-10 -translate-x-1/2 rounded-full bg-[var(--ds-borda)]" />
          <h2 className="pt-3 text-base font-semibold">Figurinhas</h2>
          <button type="button" onClick={fechar} aria-label="Fechar figurinhas" className="mt-2 grid size-11 place-items-center rounded-full">
            <XIcon size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-5">
          <GrupoGaveta titulo="Música">
            <ItemGaveta larga nome="Tocando agora" aoTocar={() => escolher({ tipo: "tocando", variante: "escuro" })}>
              <FigurinhaTocandoAgora faixa={FAIXA} style={grande} />
            </ItemGaveta>
            <ItemGaveta larga nome="Música" aoTocar={() => escolher({ tipo: "musica", tamanho: "medio", variante: "escuro" })}>
              <CartaoMusica faixa={FAIXA} tamanho="medio" style={grande} />
            </ItemGaveta>
          </GrupoGaveta>
          <GrupoGaveta titulo="Lançamento">
            <ItemGaveta larga nome="Novo single" aoTocar={() => escolher({ tipo: "novo", variante: "ambar" })}>
              <FigurinhaNovoSingle style={grande} />
            </ItemGaveta>
            <ItemGaveta larga nome="Ouça na radioOn" aoTocar={() => escolher({ tipo: "ouca", variante: "claro" })}>
              <FigurinhaOucaNaRadioOn style={grande} />
            </ItemGaveta>
            <ItemGaveta larga nome="Contagem regressiva" aoTocar={() => escolher({ tipo: "contagem", variante: "escuro" })}>
              <FigurinhaContagem titulo={FAIXA.titulo} restante={RESTANTE} style={grande} />
            </ItemGaveta>
            <ItemGaveta larga nome="Ao vivo" aoTocar={() => escolher({ tipo: "aovivo" })}>
              <FigurinhaAoVivo style={{ width: "62%", height: "auto" }} />
            </ItemGaveta>
          </GrupoGaveta>
          <GrupoGaveta titulo="Interação">
            <ItemGaveta larga nome="Enquete" aoTocar={() => escolher({ tipo: "enquete", variante: "claro" })}>
              <FigurinhaEnquete pergunta={ENQUETE.pergunta} opcoes={ENQUETE.opcoes} style={grande} />
            </ItemGaveta>
          </GrupoGaveta>
          <GrupoGaveta titulo="Objetos">
            {OBJETOS.map((o) => (
              <ItemGaveta key={o.id} nome={o.nome} aoTocar={() => escolher({ tipo: "objeto", objeto: o.id, variante: "escuro" })}>
                <FigurinhaObjeto id={o.id} style={grande} />
              </ItemGaveta>
            ))}
          </GrupoGaveta>
        </div>
      </div>
    </div>
  );
}

const TAMANHOS: readonly { id: TamanhoCartao; nome: string }[] = [
  { id: "pequeno", nome: "Pequeno" },
  { id: "medio", nome: "Médio" },
  { id: "grande", nome: "Grande" },
];

/** Música no story: tamanho do cartão e o trecho de 15 s que toca para quem vê. */
function PainelMusica({ tamanho, mudarTamanho, concluir }: { tamanho: TamanhoCartao; mudarTamanho: (t: TamanhoCartao) => void; concluir: () => void }) {
  const barras = Array.from({ length: 48 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45)));
  return (
    <div className="flex w-full max-w-[calc((100dvh-76px)*9/16)] flex-col gap-3 bg-[var(--ds-bg-2)] px-4 pt-3 pb-4 md:max-w-[calc((100dvh-140px)*9/16)] md:rounded-2xl">
      <div className="flex items-center gap-3">
        <div role="radiogroup" aria-label="Tamanho do cartão" className="grid flex-1 grid-cols-3 gap-1 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-1">
          {TAMANHOS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === tamanho}
              onClick={() => mudarTamanho(t.id)}
              className={`min-h-10 rounded-[calc(var(--ds-raio)-4px)] text-sm font-semibold ${t.id === tamanho ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "text-[var(--ds-texto-2)]"}`}
            >
              {t.nome}
            </button>
          ))}
        </div>
        <button type="button" onClick={concluir} aria-label="Concluir música" className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--ds-texto)] text-[var(--ds-bg)]">
          <CheckIcon size={22} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex h-12 items-center gap-[2px] overflow-hidden rounded-lg bg-[var(--ds-surface)] px-2" aria-label="Trecho: 0:42 a 0:57" role="img">
        {barras.map((h, i) => (
          <span key={i} style={{ height: `${h * 70}%` }} className={`w-1 shrink-0 rounded-full ${i >= 14 && i < 30 ? "bg-[var(--ds-destaque)]" : "bg-[var(--ds-texto-2)] opacity-50"}`} />
        ))}
        <span aria-hidden="true" className="absolute inset-y-1 left-[29%] w-[33%] rounded-md border-2 border-[var(--ds-texto)]" />
      </div>
      <p className="text-center text-xs text-[var(--ds-texto-2)] tabular-nums">0:42 – 0:57 · arraste para escolher o trecho</p>
    </div>
  );
}

/* ---------------------------------------------------------------- pacote ---------------------------------------------------------------- */

function Pacote() {
  const v: Variante[] = ["escuro", "claro", "ambar"];
  const auto = { height: "auto", maxWidth: "100%" } as const;
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 text-[var(--ds-texto)] md:px-8">
      <h1 className="text-2xl font-bold">Pacote radioOn</h1>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Objetos · escuro, claro e âmbar (tocar alterna)</h2>
        <ul className="grid grid-cols-7 gap-2 md:max-w-2xl">
          {v.flatMap((variante) =>
            OBJETOS.map((o) => (
              <li key={`${variante}-${o.id}`}>
                <FigurinhaObjeto id={o.id} variante={variante} rotulo={`${o.nome} (${variante})`} style={{ width: "100%", height: "auto" }} />
              </li>
            )),
          )}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Lançamento e música</h2>
        <div className="flex flex-wrap items-start gap-3">
          <FigurinhaTocandoAgora faixa={FAIXA} style={auto} />
          <FigurinhaNovoSingle style={auto} />
          <FigurinhaNovoSingle variante="escuro" style={auto} />
          <FigurinhaAoVivo style={auto} />
          <FigurinhaOucaNaRadioOn style={auto} />
          <FigurinhaOucaNaRadioOn variante="escuro" style={auto} />
          <FigurinhaContagem titulo={FAIXA.titulo} restante={RESTANTE} style={auto} />
          <FigurinhaEnquete pergunta={ENQUETE.pergunta} opcoes={ENQUETE.opcoes} style={auto} />
          <FigurinhaEnquete pergunta={ENQUETE.pergunta} opcoes={ENQUETE.opcoes} votos={[64, 36]} variante="escuro" style={auto} />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Cartão de música · 3 tamanhos</h2>
        <div className="flex flex-wrap items-end gap-3">
          {(["pequeno", "medio", "grande"] as const).map((t) => (
            <CartaoMusica key={t} faixa={FAIXA} tamanho={t} style={auto} />
          ))}
          <CartaoMusica faixa={FAIXA} tamanho="medio" variante="claro" style={auto} />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Selo de lançamento fora do story</h2>
        <div className="flex max-w-md items-center gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-2">
          <span aria-hidden="true" className="size-12 shrink-0 rounded-md bg-[linear-gradient(135deg,var(--ds-destaque),var(--ds-bg-2))]" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{FAIXA.titulo}</p>
            <p className="truncate text-sm text-[var(--ds-texto-2)]">{FAIXA.artista}</p>
          </div>
          <FigurinhaNovoSingle style={{ width: 84, height: "auto" }} />
        </div>
      </section>
    </main>
  );
}

/* ---------------------------------------------------------------- ícones ---------------------------------------------------------------- */

function Barra({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-semibold text-[var(--ds-texto-2)]">{titulo}</figcaption>
      <ul className="grid grid-cols-5 rounded-[var(--ds-raio)] bg-[var(--ds-bg-2)] py-2">{children}</ul>
    </figure>
  );
}

function Icones() {
  const antes = [
    { nome: "Rádio", I: Home },
    { nome: "Explorar", I: Compass },
    { nome: "Buscar", I: Search },
    { nome: "Biblioteca", I: Library },
    { nome: "Criar", I: SquarePlus },
  ];
  const depois: { nome: string; I: Icon }[] = [
    { nome: "Rádio", I: HouseIcon },
    { nome: "Explorar", I: CompassIcon },
    { nome: "Buscar", I: MagnifyingGlassIcon },
    { nome: "Biblioteca", I: BooksIcon },
    { nome: "Criar", I: PlusSquareIcon },
  ];
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 text-[var(--ds-texto)] md:px-8">
      <h1 className="text-2xl font-bold">Ícones: lucide → Phosphor</h1>
      <p className="max-w-prose text-sm text-[var(--ds-texto-2)]">
        Regular no geral, preenchido no estado ativo (aba atual, curtido, salvo), duotone só em ilustração. Phosphor é MIT, sem crédito na tela.
      </p>
      <div className="grid gap-4 md:max-w-xl">
        <Barra titulo="Antes (lucide)">
          {antes.map(({ nome, I }, i) => (
            <li key={nome} className={`flex flex-col items-center gap-1 text-xs ${i === 0 ? "text-[var(--ds-destaque)]" : "text-[var(--ds-texto-2)]"}`}>
              <I className="size-6" aria-hidden="true" />
              {nome}
            </li>
          ))}
        </Barra>
        <Barra titulo="Depois (Phosphor; ativo preenchido)">
          {depois.map(({ nome, I }, i) => (
            <li key={nome} className={`flex flex-col items-center gap-1 text-xs ${i === 0 ? "text-[var(--ds-destaque)]" : "text-[var(--ds-texto-2)]"}`}>
              <I size={24} weight={i === 0 ? "fill" : "regular"} aria-hidden="true" />
              {nome}
            </li>
          ))}
        </Barra>
      </div>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Mapa de equivalência ({MAPA_ICONES.length} ícones)</caption>
        <thead className="text-[var(--ds-texto-2)]">
          <tr>
            <th scope="col" className="py-2 font-semibold">lucide</th>
            <th scope="col" className="py-2 font-semibold">Phosphor</th>
            <th scope="col" className="py-2 font-semibold">regular · duotone · fill</th>
          </tr>
        </thead>
        <tbody>
          {MAPA_ICONES.map(({ lucide, phosphor, Icone, peso }) => (
            <tr key={lucide} className="border-t border-[var(--ds-borda)]">
              <td className="py-1.5 font-mono text-xs">{lucide}</td>
              <td className="py-1.5 font-mono text-xs">
                {phosphor}
                {peso ? ` (${peso})` : ""}
              </td>
              <td className="py-1.5">
                <span className="flex gap-3" aria-hidden="true">
                  <Icone size={22} weight="regular" />
                  <Icone size={22} weight="duotone" className="text-[var(--ds-destaque)]" />
                  <Icone size={22} weight="fill" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
