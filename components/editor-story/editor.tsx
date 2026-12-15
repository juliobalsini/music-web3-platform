"use client";

import {
  ArrowUUpLeftIcon,
  CheckIcon,
  ImageSquareIcon,
  MagicWandIcon,
  MusicNotesIcon,
  PaletteIcon,
  StickerIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TrashIcon,
  UserIcon,
  XIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { usePlayer } from "@/components/player-provider";
import { PainelCompartilharAlvo } from "@/components/story-paineis";
import { Mensagem } from "@/components/ui";
import { erroDoBucket } from "@/lib/storage/messages";
import {
  ALINHAMENTOS,
  ALTURA,
  CORES_TEXTO,
  corSobre,
  cssDoFundo,
  ESTILOS,
  estiloDe,
  FILTROS,
  FUNDOS,
  fundoDaCapa,
  fonteCanvas,
  fotoInicial,
  gestoDoisDedos,
  girarIndice,
  LARGURA,
  LARGURA_MAX_TEXTO,
  limitarEscala,
  MAX_FOTO_ORIGINAL_BYTES,
  montarBloco,
  naLixeira,
  PADDING_DESTAQUE,
  resumoDosTextos,
  TAMANHO_BASE,
  temDestaque,
  textoExibido,
  type FaixaDoEditor,
  type FiltroId,
  type FotoStory,
  type TextoStory,
} from "@/lib/stories/editor";
import {
  alternaCor,
  caixaCartao,
  caixaFigurinha,
  empilhar,
  figurinhaNova,
  musicaNova,
  proximaVariante,
  type FigurinhaStory,
  type MusicaStory,
  type Posicao,
  type TamanhoCartao,
} from "@/lib/stories/figurinhas";
import type { Interativo, TipoInterativo } from "@/lib/stories/interativos";
import { MAX_TEXTO } from "@/lib/stories/rules";
import { useAgora } from "@/components/use-agora";

import { carregarCapa, type CapaCarregada } from "./capa";
import { carregarFontes, exportarWebp, familias, medirCom, type CamadaSvg } from "./exportar";
import { FigurinhaNoPalco, GavetaFigurinhas, InterativoNoPalco, MusicaNoPalco, type EscolhaGaveta } from "./figurinhas-palco";
import { PainelInterativo } from "./interativo";
import { SeletorMusica } from "./seletor-musica";

type Ponto = { x: number; y: number };
/** Alvos do gesto: a foto, a música, uma figurinha (`fig:<id>`) ou o id de um texto. */
const FOTO = "foto";
const MUSICA = "musica";
const FIG = "fig:";
/** Enquete ou contagem (#387): uma por story, desenhada por cima da imagem no visualizador. */
const INTER = "interativo";
type FotoNoEditor = FotoStory & { imagem: HTMLImageElement };

/** Tudo o que o Desfazer volta (o fundo fica de fora: deslizar já é reversível). */
type Cena = { textos: TextoStory[]; foto: FotoNoEditor | null; musica: MusicaStory | null; figurinhas: FigurinhaStory[]; interativo: Interativo | null };
const CENA_VAZIA: Cena = { textos: [], foto: null, musica: null, figurinhas: [], interativo: null };

type Gesto = {
  alvo: string | null;
  /** Invólucro do item: o movimento escreve o `transform` direto nele (sem re-render por quadro). */
  no: HTMLElement | null;
  ponteiros: Map<number, Ponto>;
  inicio: Map<number, Ponto>;
  base: Posicao;
  atual: Posicao;
  movido: boolean;
};

const ALINHAR = {
  center: { Icone: TextAlignCenterIcon, nome: "centralizado" },
  left: { Icone: TextAlignLeftIcon, nome: "à esquerda" },
  right: { Icone: TextAlignRightIcon, nome: "à direita" },
} as const;

/** Ícone solto sobre o canvas, branco com sombra suave. */
const botaoFlutuante =
  "foco-claro flex size-11 items-center justify-center rounded-full text-white [filter:drop-shadow(0_1px_3px_rgb(0_0_0/0.55))] transition-[transform,opacity] duration-150 hover:scale-110 active:scale-90 disabled:opacity-40 disabled:hover:scale-100 motion-reduce:transition-none";

function aplicarNo(no: HTMLElement, p: Posicao) {
  no.style.left = `${p.x}px`;
  no.style.top = `${p.y}px`;
  no.style.transform = `rotate(${p.rotacao}rad) scale(${p.escala})`;
}

const pos = (t: Posicao): Posicao => ({ x: t.x, y: t.y, escala: t.escala, rotacao: t.rotacao });

/** Filtros da prévia: as mesmas matrizes que o canvas aplica ao publicar (sRGB, como os pixels). */
function DefsFiltros() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      {FILTROS.map((f) => (
        <filter key={f.id} id={`story-filtro-${f.id}`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={f.matriz.join(" ")} />
        </filter>
      ))}
    </svg>
  );
}

const filtroCss = (id: FiltroId) => (id === "original" ? undefined : `url(#story-filtro-${id})`);

/** Lê a foto da galeria só no aparelho (nada sobe até publicar). O endereço temporário é liberado logo após decodificar. */
async function carregarImagem(arquivo: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(arquivo);
  try {
    const imagem = new Image();
    imagem.decoding = "async";
    imagem.src = url;
    await imagem.decode();
    return imagem;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Foto desenhada num canvas (lado maior ≤ `lado` px): a tela não guarda o arquivo original como endereço e a prévia pesa
 * menos na memória. O filtro de CSS vale para o canvas igual a uma imagem.
 */
function FotoCanvas({
  imagem,
  lado,
  ...props
}: {
  imagem: HTMLImageElement;
  lado: number;
} & React.CanvasHTMLAttributes<HTMLCanvasElement>) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const s = Math.min(1, lado / Math.max(imagem.naturalWidth, imagem.naturalHeight, 1));
    c.width = Math.max(1, Math.round(imagem.naturalWidth * s));
    c.height = Math.max(1, Math.round(imagem.naturalHeight * s));
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imagem, 0, 0, c.width, c.height);
  }, [imagem, lado]);
  return <canvas ref={ref} {...props} />;
}

/**
 * Editor de story em tela cheia (#249; v2 na #387): deslizar troca o fundo; tocar escreve direto no palco; arrastar move;
 * dois dedos escalam e giram; soltar na lixeira apaga; Desfazer volta até 30 passos. Figurinhas do pacote radioOn e o
 * cartão de música são SVG: o mesmo desenho vira pixels ao publicar. "Publicar" monta um WebP 1080 × 1920 e usa a mesma API
 * de antes (`POST /api/stories` + upload assinado).
 */
export function EditorStory({ teste = false, faixas = [] }: { teste?: boolean; faixas?: readonly FaixaDoEditor[] }) {
  const router = useRouter();
  const player = usePlayer();
  const palco = useRef<HTMLDivElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const [k, setK] = useState(0);
  const [fam, setFam] = useState<{ sans: string; mono: string } | null>(null);
  const [fundoIdx, setFundoIdx] = useState(0);
  const [cena, setCena] = useState<Cena>(CENA_VAZIA);
  const [pilha, setPilha] = useState<Cena[]>([]);
  const { textos, foto, musica, figurinhas, interativo } = cena;
  const [painelInter, setPainelInter] = useState<TipoInterativo | null>(null);
  // Contagem no palco: o relógio só anda quando há uma (a cada 30 s basta para minutos).
  const agora = useAgora(30_000, interativo?.tipo === "contagem" || painelInter === "contagem");
  const seletor = useRef<HTMLInputElement>(null);
  /** Texto em digitação e a cena de antes (um só passo do Desfazer por edição). */
  const [editando, setEditando] = useState<{ id: string; antes: Cena } | null>(null);
  const [lixeira, setLixeira] = useState<"oculta" | "visivel" | "ativa">("oculta");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [publicado, setPublicado] = useState<{ id: string; aviso: string } | null>(null);
  const [capa, setCapa] = useState<CapaCarregada | null>(null);
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [compartilhar, setCompartilhar] = useState(false);
  const [filtrosAberto, setFiltrosAbertos] = useState(false);
  // Com música, o fundo "Cor da capa" entra no fim da lista.
  const fundos = useMemo(() => (musica && capa ? [...FUNDOS, fundoDaCapa(capa.cores)] : FUNDOS), [musica, capa]);
  const fundo = fundos[fundoIdx % fundos.length];
  const atual = editando ? (textos.find((t) => t.id === editando.id) ?? null) : null;
  const tocando = player.atual ? { titulo: player.atual.title, artista: player.atual.artistName } : null;

  // Escala do palco (unidades 1080 × 1920 → pixels da tela) e fontes reais antes de medir.
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / LARGURA));
    ro.observe(el);
    const f = familias();
    carregarFontes(f).then(() => setFam(f));
    return () => ro.disconnect();
  }, []);

  /** Muda a cena guardando a anterior no Desfazer. */
  function mudarCena(proxima: Cena) {
    if (proxima === cena) return;
    setPilha((p) => empilhar(p, cena));
    setCena(proxima);
  }

  function desfazer() {
    const anterior = pilha.at(-1);
    if (!anterior) return;
    setPilha((p) => p.slice(0, -1));
    setCena(anterior);
  }

  async function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    if (!arquivo.type.startsWith("image/") || arquivo.size > MAX_FOTO_ORIGINAL_BYTES) return setErro("Escolha uma foto (até 30 MB).");
    try {
      const imagem = await carregarImagem(arquivo);
      mudarCena({ ...cena, foto: { ...fotoInicial(imagem.naturalWidth, imagem.naturalHeight), imagem } });
    } catch {
      setErro("Não consegui abrir essa foto. Tente outra.");
    }
  }

  const blocos = useMemo(() => {
    if (!fam) return new Map<string, ReturnType<typeof montarBloco> & { fonte: string }>();
    return new Map(
      textos.map((t) => {
        const fonte = fonteCanvas(t.estilo, fam);
        return [t.id, { ...montarBloco(textoExibido(t), t.alinhamento, medirCom(fonte)), fonte }];
      }),
    );
  }, [textos, fam]);

  /** Durante a digitação o texto muda sem empilhar (o passo do Desfazer é a edição inteira). */
  function mudarTexto(id: string, parcial: Partial<TextoStory>) {
    setCena((c) => ({ ...c, textos: c.textos.map((t) => (t.id === id ? { ...t, ...parcial } : t)) }));
  }

  function novoTexto(x = LARGURA / 2, y = ALTURA * 0.42) {
    const id = crypto.randomUUID();
    const t: TextoStory = { id, texto: "", x, y, escala: 1, rotacao: 0, estilo: "classica", cor: "#ffffff", alinhamento: "center" };
    setEditando({ id, antes: cena });
    setCena({ ...cena, textos: [...textos, t] });
  }

  function editarTexto(id: string) {
    setEditando({ id, antes: cena });
  }

  function concluirEdicao() {
    if (!editando) return;
    const final = { ...cena, textos: cena.textos.filter((t) => t.texto.trim()) };
    const mudou = JSON.stringify(final.textos) !== JSON.stringify(editando.antes.textos);
    if (mudou) setPilha((p) => empilhar(p, editando.antes));
    setCena(mudou ? final : editando.antes);
    setEditando(null);
  }

  function trocarFundo(delta: number) {
    setFundoIdx((i) => girarIndice(i % fundos.length, delta, fundos.length));
  }

  function noPalco(e: React.PointerEvent): Ponto {
    const r = palco.current!.getBoundingClientRect();
    const escala = k || 1;
    return { x: (e.clientX - r.left) / escala, y: (e.clientY - r.top) / escala };
  }

  function semMusica(c: Cena): Cena {
    setFundoIdx((i) => (i >= FUNDOS.length ? 0 : i));
    return { ...c, musica: null };
  }

  async function escolherMusica(faixa: FaixaDoEditor, inicio: number, tamanho: TamanhoCartao) {
    setSeletorAberto(false);
    const c = await carregarCapa(faixa);
    setCapa(c);
    mudarCena({ ...cena, musica: musica ? { ...musica, faixa, inicio, tamanho } : musicaNova(faixa, inicio, tamanho) });
    // Sem foto, o fundo passa a ser a cor da capa (deslizar volta aos outros).
    if (!foto) setFundoIdx(FUNDOS.length);
  }

  async function escolherNaGaveta(e: EscolhaGaveta) {
    setGavetaAberta(false);
    if (e.tipo === "musica") return setSeletorAberto(true);
    if (e.tipo === "enquete" || e.tipo === "contagem") return setPainelInter(e.tipo);
    const extra: Parameters<typeof figurinhaNova>[3] = { objeto: e.tipo === "objeto" ? e.objeto : undefined };
    if (e.tipo === "tocando" && player.atual && tocando) extra.faixa = { ...tocando, capa: (await carregarCapa(player.atual)).dataUrl };
    mudarCena({ ...cena, figurinhas: [...figurinhas, figurinhaNova(crypto.randomUUID(), e.tipo, figurinhas.length, extra)] });
  }

  function concluirInterativo(i: Interativo) {
    setPainelInter(null);
    mudarCena({ ...cena, interativo: i });
  }

  function itemDo(c: Cena, alvo: string | null): Posicao | null {
    if (!alvo) return null;
    if (alvo === INTER) return c.interativo;
    if (alvo === FOTO) return c.foto;
    if (alvo === MUSICA) return c.musica;
    if (alvo.startsWith(FIG)) return c.figurinhas.find((x) => x.id === alvo.slice(FIG.length)) ?? null;
    return c.textos.find((x) => x.id === alvo) ?? null;
  }

  function comPosicao(c: Cena, alvo: string, p: Partial<Posicao>): Cena {
    if (alvo === FOTO) return c.foto ? { ...c, foto: { ...c.foto, ...p } } : c;
    if (alvo === INTER) return c.interativo ? { ...c, interativo: { ...c.interativo, ...p } } : c;
    if (alvo === MUSICA) return c.musica ? { ...c, musica: { ...c.musica, ...p } } : c;
    if (alvo.startsWith(FIG)) return { ...c, figurinhas: c.figurinhas.map((x) => (x.id === alvo.slice(FIG.length) ? { ...x, ...p } : x)) };
    return { ...c, textos: c.textos.map((x) => (x.id === alvo ? { ...x, ...p } : x)) };
  }

  function semItem(c: Cena, alvo: string): Cena {
    if (alvo === FOTO) return { ...c, foto: null };
    if (alvo === INTER) return { ...c, interativo: null };
    if (alvo === MUSICA) return semMusica(c);
    if (alvo.startsWith(FIG)) return { ...c, figurinhas: c.figurinhas.filter((x) => x.id !== alvo.slice(FIG.length)) };
    return { ...c, textos: c.textos.filter((x) => x.id !== alvo) };
  }

  /** Toque na figurinha ou no cartão: troca a cor (escuro → claro → âmbar). */
  function trocarCor(c: Cena, alvo: string): Cena {
    if (alvo === MUSICA) return c.musica ? { ...c, musica: { ...c.musica, variante: proximaVariante(c.musica.variante) } } : c;
    const id = alvo.slice(FIG.length);
    return { ...c, figurinhas: c.figurinhas.map((x) => (x.id === id && alternaCor(x.tipo) ? { ...x, variante: proximaVariante(x.variante) } : x)) };
  }

  /** Alternativa aos gestos para teclado: setas movem, + e − escalam, [ e ] giram, Delete tira, Enter troca a cor. */
  function teclaNoItem(alvo: string) {
    return (e: React.KeyboardEvent) => {
      const item = itemDo(cena, alvo);
      if (!item) return;
      const passo = e.shiftKey ? 120 : 40;
      const setas: Record<string, [number, number]> = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] };
      if (setas[e.key]) mudarCena(comPosicao(cena, alvo, { x: item.x + setas[e.key][0], y: item.y + setas[e.key][1] }));
      else if (e.key === "+" || e.key === "=") mudarCena(comPosicao(cena, alvo, { escala: limitarEscala(item.escala * 1.1) }));
      else if (e.key === "-") mudarCena(comPosicao(cena, alvo, { escala: limitarEscala(item.escala / 1.1) }));
      else if (e.key === "[" || e.key === "]") mudarCena(comPosicao(cena, alvo, { rotacao: item.rotacao + (e.key === "[" ? -0.08 : 0.08) }));
      else if (e.key === "Delete" || e.key === "Backspace") mudarCena(semItem(cena, alvo));
      else if (alvo === INTER && interativo && (e.key === "Enter" || e.key === " ")) setPainelInter(interativo.tipo);
      else if ((alvo === MUSICA || alvo.startsWith(FIG)) && (e.key === "Enter" || e.key === " ")) mudarCena(trocarCor(cena, alvo));
      else return;
      e.preventDefault();
    };
  }

  function rebasear(g: Gesto) {
    g.inicio = new Map(g.ponteiros);
    g.base = g.atual;
  }

  function aoPressionar(e: React.PointerEvent<HTMLDivElement>) {
    if (editando || publicado || seletorAberto || gavetaAberta || painelInter) return;
    const p = noPalco(e);
    const g = gesto.current;
    if (g) {
      // Segundo dedo (em qualquer lugar do palco) entra no gesto do item.
      if (!g.alvo || g.ponteiros.size >= 2) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      g.ponteiros.set(e.pointerId, p);
      g.movido = true;
      rebasear(g);
      return;
    }
    const no = (e.target as HTMLElement).closest<HTMLElement>("[data-alvo]");
    const alvo = no?.dataset.alvo ?? null;
    const t = itemDo(cena, alvo);
    e.currentTarget.setPointerCapture(e.pointerId);
    const base = t ? pos(t) : { x: 0, y: 0, escala: 1, rotacao: 0 };
    gesto.current = { alvo: t ? alvo : null, no: t ? no : null, ponteiros: new Map([[e.pointerId, p]]), inicio: new Map([[e.pointerId, p]]), base, atual: base, movido: false };
  }

  function aoMover(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || !g.ponteiros.has(e.pointerId)) return;
    const p = noPalco(e);
    g.ponteiros.set(e.pointerId, p);
    if (!g.alvo || !g.no) return;
    const ids = [...g.ponteiros.keys()];
    if (ids.length === 2) {
      const ini = ids.map((i) => g.inicio.get(i)!) as [Ponto, Ponto];
      const agora = ids.map((i) => g.ponteiros.get(i)!) as [Ponto, Ponto];
      const { escala, rotacao } = gestoDoisDedos(ini, agora, g.base);
      const meio = (a: [Ponto, Ponto]) => ({ x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 });
      const m0 = meio(ini);
      const m1 = meio(agora);
      g.atual = { escala, rotacao, x: g.base.x + m1.x - m0.x, y: g.base.y + m1.y - m0.y };
      aplicarNo(g.no, g.atual);
      return;
    }
    const p0 = g.inicio.get(e.pointerId);
    if (!p0) return;
    const dx = p.x - p0.x;
    const dy = p.y - p0.y;
    if (!g.movido && Math.hypot(dx, dy) < 12) return;
    if (!g.movido) g.no.style.willChange = "transform";
    g.movido = true;
    g.atual = { ...g.base, x: g.base.x + dx, y: g.base.y + dy };
    aplicarNo(g.no, g.atual);
    // Só re-renderiza quando a lixeira muda de estado (React ignora o mesmo valor).
    const sobre = naLixeira(p.y);
    g.no.style.opacity = sobre ? "0.55" : "";
    setLixeira(sobre ? "ativa" : "visivel");
  }

  function aoSoltar(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || !g.ponteiros.has(e.pointerId)) return;
    const p = noPalco(e);
    const p0 = g.inicio.get(e.pointerId) ?? p;
    const eraDois = g.ponteiros.size === 2;
    g.ponteiros.delete(e.pointerId);
    if (eraDois) {
      rebasear(g);
      return;
    }
    gesto.current = null;
    setLixeira("oculta");
    if (g.no) {
      g.no.style.willChange = "";
      g.no.style.opacity = "";
    }
    const dx = p.x - p0.x;
    const dy = p.y - p0.y;
    const alvo = g.alvo;
    if (alvo && g.movido) {
      mudarCena(naLixeira(p.y) ? semItem(cena, alvo) : comPosicao(cena, alvo, g.atual));
      return;
    }
    // Tocar na enquete/contagem reabre o formulário.
    if (alvo === INTER && cena.interativo) return setPainelInter(cena.interativo.tipo);
    if (alvo === MUSICA || alvo?.startsWith(FIG)) return mudarCena(trocarCor(cena, alvo));
    // Tocar na foto escreve por cima (como no palco vazio).
    if (alvo === FOTO) return novoTexto(p.x, Math.min(p.y, ALTURA * 0.8));
    if (alvo) return editarTexto(alvo);
    if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.5) trocarFundo(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 20) novoTexto(p.x, Math.min(p.y, ALTURA * 0.8));
  }

  function aoCancelar(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    g?.ponteiros.delete(e.pointerId);
    if (g && !g.ponteiros.size) {
      // Gesto interrompido: o item volta para onde estava.
      const t = itemDo(cena, g.alvo);
      if (g.no && t) {
        aplicarNo(g.no, pos(t));
        g.no.style.willChange = "";
        g.no.style.opacity = "";
      }
      gesto.current = null;
      setLixeira("oculta");
    }
  }

  function fechar() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  /** Cartão de música e figurinhas, na ordem da tela, com o SVG que está no palco. */
  function camadasSvg(): CamadaSvg[] {
    const svgDe = (alvo: string) => palco.current?.querySelector<SVGSVGElement>(`[data-alvo="${CSS.escape(alvo)}"] svg`) ?? null;
    const lista: CamadaSvg[] = [];
    if (musica) {
      const svg = svgDe(MUSICA);
      if (svg) lista.push({ ...pos(musica), ...caixaCartao(musica.tamanho), svg });
    }
    for (const f of figurinhas) {
      const svg = svgDe(FIG + f.id);
      if (svg) lista.push({ ...pos(f), ...caixaFigurinha(f.tipo), svg });
    }
    return lista;
  }

  async function publicar() {
    setEnviando(true);
    setErro(null);
    try {
      let arquivo: File;
      try {
        arquivo = await exportarWebp(fundo, textos, foto, camadasSvg());
      } catch {
        return setErro("Não consegui montar a imagem do story. Tente de novo.");
      }
      if (teste) {
        setPublicado({ id: "teste", aviso: "" });
        setCompartilhar(true);
        return;
      }
      const r = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: resumoDosTextos(textos, MAX_TEXTO),
          trackId: musica?.faixa.id ?? null,
          clipStart: musica ? musica.inicio : null,
          interativo,
          image: { contentType: arquivo.type, size: arquivo.size },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErro(typeof j.error === "string" ? j.error : "Não foi possível publicar agora.");
      let aviso = "";
      if (j.imageUploadUrl) {
        const st = await fetch(j.imageUploadUrl, { method: "PUT", headers: { "Content-Type": j.imageContentType }, body: arquivo })
          .then((x) => x.status)
          .catch(() => 0);
        if (st >= 200 && st < 300) await fetch(`/api/stories/${j.storyId}/imagem`, { method: "POST" });
        else aviso = `A imagem não subiu: ${st ? erroDoBucket(st) : "falha de rede ou limite diário."}`;
      }
      setPublicado({ id: j.storyId, aviso });
      // Ao publicar, já oferece o compartilhar (Instagram recebe o cartão 9:16 do story).
      setCompartilhar(true);
    } catch {
      setErro("Envio interrompido. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const livre = !editando && !publicado && !seletorAberto && !gavetaAberta && !painelInter && lixeira === "oculta";

  return (
    <div className="tema-escuro fixed inset-0 z-[60] flex items-center justify-center bg-night-900 text-white" data-testid="editor-story" data-pronto={fam && k > 0 ? "1" : undefined}>
      <h1 className="sr-only">Novo story</h1>
      <p aria-live="polite" className="sr-only">
        Fundo: {fundo.nome}
        {foto ? `. Foto com filtro ${FILTROS.find((f) => f.id === foto.filtro)?.nome}` : ""}
      </p>
      <DefsFiltros />
      <input ref={seletor} type="file" accept="image/*" className="hidden" tabIndex={-1} aria-hidden="true" onChange={escolherFoto} data-testid="editor-foto-arquivo" />
      <div
        ref={palco}
        data-testid="editor-palco"
        className="relative aspect-[9/16] max-h-dvh w-[min(100vw,calc(100dvh*9/16))] touch-none overflow-hidden select-none sm:rounded-2xl"
        style={{ background: cssDoFundo(fundo) }}
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={aoCancelar}
      >
        {/* Camada em unidades de exportação (1080 × 1920), reduzida para a tela: o que se vê é o que publica. */}
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: LARGURA, height: ALTURA, transform: `scale(${k})` }}>
          {foto && (
            <div data-alvo={FOTO} className="absolute" style={{ left: foto.x, top: foto.y, transform: `rotate(${foto.rotacao}rad) scale(${foto.escala})` }}>
              <FotoCanvas
                imagem={foto.imagem}
                lado={1440}
                role="img"
                aria-label="Sua foto (setas movem, + e − mudam o tamanho, Delete tira)"
                tabIndex={0}
                onKeyDown={teclaNoItem(FOTO)}
                className="absolute max-w-none cursor-grab outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
                style={{ left: -foto.largura / 2, top: -foto.altura / 2, width: foto.largura, height: foto.altura, filter: filtroCss(foto.filtro) }}
              />
            </div>
          )}
          {musica && <MusicaNoPalco m={musica} capa={capa?.dataUrl ?? null} alvo={MUSICA} onKeyDown={teclaNoItem(MUSICA)} />}
          {figurinhas.map((f) => (
            <FigurinhaNoPalco key={f.id} f={f} alvo={FIG + f.id} onKeyDown={teclaNoItem(FIG + f.id)} />
          ))}
          {interativo && <InterativoNoPalco i={interativo} agora={agora} alvo={INTER} onKeyDown={teclaNoItem(INTER)} />}
          {textos.map((t) => {
            const b = blocos.get(t.id);
            if (!b || t.id === editando?.id) return null;
            const passo = b.altura / Math.max(1, b.linhas.length);
            const destaque = temDestaque(t);
            return (
              <div key={t.id} data-alvo={t.id} className="absolute" style={{ left: t.x, top: t.y, transform: `rotate(${t.rotacao}rad) scale(${t.escala})` }}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Editar texto: ${t.texto}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      editarTexto(t.id);
                    } else teclaNoItem(t.id)(e);
                  }}
                  className="absolute cursor-grab rounded-lg outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
                  style={{ left: -b.largura / 2, top: -b.altura / 2, width: b.largura, height: b.altura, font: b.fonte }}
                >
                  {b.linhas.map((l, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="absolute whitespace-pre"
                      style={{
                        left: l.x + b.largura / 2 - (destaque ? PADDING_DESTAQUE.x : 0),
                        top: l.y + b.altura / 2 - (destaque ? PADDING_DESTAQUE.y : 0),
                        lineHeight: `${passo}px`,
                        color: destaque ? corSobre(t.cor) : t.cor,
                        background: destaque && l.texto ? t.cor : undefined,
                        padding: destaque ? `${PADDING_DESTAQUE.y}px ${PADDING_DESTAQUE.x}px` : undefined,
                        borderRadius: 14,
                      }}
                    >
                      {l.texto}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pontos dos fundos. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.25rem)] flex justify-center gap-1.5">
          {fundos.map((f, i) => (
            <span key={f.id} className={`h-1.5 rounded-full bg-white transition-all duration-200 ${i === fundoIdx % fundos.length ? "w-4 opacity-100" : "w-1.5 opacity-45"}`} />
          ))}
        </div>

        {/* Topo: fechar; ferramentas em coluna à direita (somem ao arrastar). */}
        {livre && (
          <>
            <div className="absolute top-0 left-0 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]" onPointerDown={(e) => e.stopPropagation()}>
              <button type="button" onClick={fechar} aria-label="Fechar" className={botaoFlutuante}>
                <XIcon size={28} weight="bold" aria-hidden="true" />
              </button>
            </div>
            <ul
              aria-label="Ferramentas"
              className="absolute top-0 right-0 flex flex-col items-center gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <li>
                <button type="button" onClick={() => novoTexto()} aria-label="Adicionar texto" className={`${botaoFlutuante} text-xl font-black`}>
                  Aa
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setGavetaAberta(true)} aria-label="Adicionar figurinha" aria-haspopup="dialog" className={botaoFlutuante}>
                  <StickerIcon size={26} weight="bold" aria-hidden="true" />
                </button>
              </li>
              {faixas.length > 0 && (
                <li>
                  <button type="button" onClick={() => setSeletorAberto(true)} aria-label={musica ? "Trocar música" : "Adicionar música"} className={botaoFlutuante}>
                    <MusicNotesIcon size={26} weight="bold" aria-hidden="true" />
                  </button>
                </li>
              )}
              <li>
                <button type="button" onClick={() => seletor.current?.click()} aria-label={foto ? "Trocar foto" : "Adicionar foto"} className={botaoFlutuante}>
                  <ImageSquareIcon size={26} weight="bold" aria-hidden="true" />
                </button>
              </li>
              <li>
                {foto ? (
                  <button type="button" onClick={() => setFiltrosAbertos((v) => !v)} aria-pressed={filtrosAberto} aria-label="Filtros da foto" className={botaoFlutuante}>
                    <MagicWandIcon size={26} weight="bold" aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" onClick={() => trocarFundo(1)} aria-label={`Trocar fundo (agora: ${fundo.nome})`} className={botaoFlutuante}>
                    <PaletteIcon size={26} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </li>
              <li>
                <button type="button" onClick={desfazer} disabled={pilha.length === 0} aria-label="Desfazer" className={botaoFlutuante}>
                  <ArrowUUpLeftIcon size={26} weight="bold" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </>
        )}

        {/* Lixeira enquanto arrasta. */}
        {lixeira !== "oculta" && (
          <div aria-hidden="true" data-testid="lixeira" className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[14%] items-center justify-center">
            <span
              className={`flex size-14 items-center justify-center rounded-full border-2 transition-transform duration-150 motion-reduce:transition-none ${
                lixeira === "ativa" ? "scale-125 border-transparent bg-[var(--ds-erro)] text-white" : "border-white/80 bg-night-900/50 text-white"
              }`}
            >
              <TrashIcon size={26} weight="bold" />
            </span>
          </div>
        )}

        {/* Base: pílula "Seu story" para publicar. */}
        {livre && (
          <div
            className={`absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] ${
              foto && filtrosAberto ? "bg-gradient-to-t from-night-900/95 via-night-900/75 to-transparent pt-20" : ""
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {erro && (
              <div className="w-full rounded-xl bg-night-900/75 p-2">
                <Mensagem tipo="erro">{erro}</Mensagem>
              </div>
            )}
            {foto && filtrosAberto && <LinhaFiltros foto={foto} escolher={(filtro) => mudarCena({ ...cena, foto: { ...foto, filtro } })} />}
            <button
              type="button"
              onClick={publicar}
              disabled={enviando}
              aria-label={enviando ? "Publicando…" : "Publicar seu story"}
              className="foco-claro inline-flex min-h-12 items-center gap-2 rounded-full bg-white py-1 pr-5 pl-1 font-bold text-night-900 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-70 disabled:hover:scale-100 motion-reduce:transition-none"
            >
              <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-brand text-sobre-destaque">
                <UserIcon size={20} weight="bold" />
              </span>
              <span aria-hidden="true">{enviando ? "Publicando…" : "Seu story"}</span>
            </button>
          </div>
        )}

        {seletorAberto && (
          <SeletorMusica
            faixas={faixas}
            inicial={musica ? { faixa: musica.faixa, inicio: musica.inicio, tamanho: musica.tamanho } : null}
            escolher={escolherMusica}
            fechar={() => setSeletorAberto(false)}
          />
        )}

        {gavetaAberta && <GavetaFigurinhas tocando={tocando} temMusicas={faixas.length > 0} fechar={() => setGavetaAberta(false)} escolher={escolherNaGaveta} />}

        {painelInter && <PainelInterativo tipo={painelInter} atual={interativo} agora={agora} concluir={concluirInterativo} fechar={() => setPainelInter(null)} />}

        {publicado && compartilhar && (
          <PainelCompartilharAlvo
            caminho={`/story/${publicado.id}`}
            texto="Story na radioOn"
            resumo={resumoDosTextos(textos, MAX_TEXTO)}
            cartaoUrl={`/api/stories/${publicado.id}/cartao`}
            arquivo={`story-radioon-${publicado.id}.png`}
            onFechar={() => setCompartilhar(false)}
          />
        )}

        {atual && fam && <ModoTexto texto={atual} k={k} fam={fam} mudar={(p) => mudarTexto(atual.id, p)} concluir={concluirEdicao} />}

        {publicado && (
          <div role="dialog" aria-modal="true" aria-labelledby="story-publicado" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night-900/75 p-8 text-center backdrop-blur-sm">
            <p id="story-publicado" className="text-2xl font-bold">
              Story publicado
            </p>
            {publicado.aviso && <Mensagem>{publicado.aviso}</Mensagem>}
            <button type="button" onClick={() => setCompartilhar(true)} className="foco-claro inline-flex min-h-12 items-center rounded-full bg-brand px-6 font-bold text-sobre-destaque">
              Compartilhar
            </button>
            {publicado.id !== "teste" && (
              <Link href={`/story/${publicado.id}`} className="foco-claro min-h-11 px-2 py-2.5 font-semibold text-white underline-offset-4 hover:underline">
                Ver story
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setPublicado(null);
                setCena(CENA_VAZIA);
                setPilha([]);
                setCapa(null);
                setFundoIdx((i) => (i >= FUNDOS.length ? 0 : i));
                setCompartilhar(false);
              }}
              className="foco-claro min-h-11 px-2 text-white/85 underline underline-offset-4"
            >
              Criar outro
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** 5 filtros em linha, cada um com a própria foto como amostra (toque escolhe). */
function LinhaFiltros({ foto, escolher }: { foto: FotoNoEditor; escolher: (f: FiltroId) => void }) {
  return (
    <div role="radiogroup" aria-label="Filtro da foto" className="flex w-full justify-center gap-1">
      {FILTROS.map((f) => {
        const ativo = foto.filtro === f.id;
        return (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => escolher(f.id)}
            className="foco-claro flex min-w-14 flex-col items-center gap-1 rounded-xl px-1 py-1"
          >
            <FotoCanvas
              imagem={foto.imagem}
              lado={96}
              aria-hidden="true"
              className={`size-11 rounded-full object-cover transition-transform duration-150 motion-reduce:transition-none ${
                ativo ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-night-900" : "opacity-90"
              }`}
              style={{ filter: filtroCss(f.id) }}
            />
            <span className={`text-xs font-semibold [text-shadow:0_1px_2px_rgb(0_17_42)] ${ativo ? "text-white" : "text-white/80"}`}>{f.nome}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Texto direto no palco (#387): o teclado abre com o cursor no story, sem caixa nem formulário. Estilos e cores em barras
 * deslizantes, alinhamento no topo e tamanho no controle vertical. Tocar fora (ou Esc) conclui.
 */
function ModoTexto({
  texto,
  k,
  fam,
  mudar,
  concluir,
}: {
  texto: TextoStory;
  k: number;
  fam: { sans: string; mono: string };
  mudar: (p: Partial<TextoStory>) => void;
  concluir: () => void;
}) {
  const campo = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    campo.current?.focus({ preventScroll: true });
  }, []);
  const estilo = estiloDe(texto.estilo);
  const destaque = temDestaque(texto);
  const alinhar = ALINHAR[texto.alinhamento];
  const proximo = ALINHAMENTOS[(ALINHAMENTOS.indexOf(texto.alinhamento) + 1) % ALINHAMENTOS.length];
  // Mesma medida do palco: 72 unidades × escala, reduzidas para a tela.
  const u = texto.escala * k;
  const familia = (mono: boolean) => (mono ? fam.mono : fam.sans);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar texto"
      className="absolute inset-0 z-10 flex flex-col bg-night-900/55"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) concluir();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") concluir();
      }}
    >
      <div className="flex items-center justify-between gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <button
          type="button"
          onClick={() => mudar({ alinhamento: proximo })}
          aria-label={`Alinhamento: ${alinhar.nome}. Trocar para ${ALINHAR[proximo].nome}`}
          className={botaoFlutuante}
        >
          <alinhar.Icone size={26} weight="bold" aria-hidden="true" />
        </button>
        <button type="button" onClick={concluir} className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-night-900 hover:bg-white/85">
          <CheckIcon size={18} weight="bold" aria-hidden="true" />
          Concluir
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-12" onPointerDown={(e) => e.target === e.currentTarget && concluir()}>
        <input
          type="range"
          min={0.5}
          max={2.5}
          step={0.05}
          value={texto.escala}
          onChange={(e) => mudar({ escala: limitarEscala(Number(e.target.value)) })}
          aria-label="Tamanho do texto"
          className="absolute top-1/2 left-3 h-44 w-6 -translate-y-1/2 accent-white [direction:rtl] [writing-mode:vertical-lr]"
        />
        <textarea
          ref={campo}
          value={texto.texto}
          onChange={(e) => mudar({ texto: e.target.value.slice(0, MAX_TEXTO) })}
          rows={1}
          aria-label="Texto do story"
          autoCapitalize="sentences"
          autoComplete="off"
          className="field-sizing-content max-h-full min-w-[2ch] resize-none overflow-hidden rounded-[0.2em] outline-none focus:outline-none focus-visible:outline-none"
          style={{
            fontFamily: familia(estilo.mono),
            fontWeight: estilo.peso,
            fontSize: TAMANHO_BASE * u,
            lineHeight: 1.25,
            textTransform: estilo.caixaAlta ? "uppercase" : undefined,
            textAlign: texto.alinhamento,
            maxWidth: `min(90%, ${Math.round(LARGURA_MAX_TEXTO * u + 8)}px)`,
            color: destaque ? corSobre(texto.cor) : texto.cor,
            background: destaque ? texto.cor : "transparent",
            padding: destaque ? `${PADDING_DESTAQUE.y * u}px ${PADDING_DESTAQUE.x * u}px` : 0,
            caretColor: destaque ? corSobre(texto.cor) : "var(--ds-destaque)",
          }}
        />
      </div>

      <div className="flex flex-col gap-1 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div role="radiogroup" aria-label="Estilo da letra" className="flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none]">
          {ESTILOS.map((s) => {
            const ativo = s.id === texto.estilo;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={ativo}
                onClick={() => mudar({ estilo: s.id })}
                style={{ fontFamily: familia(s.mono), fontWeight: s.peso }}
                className={`foco-claro min-h-11 shrink-0 rounded-full border px-4 text-sm transition-colors duration-150 ${
                  ativo ? "border-white bg-white text-night-900" : "border-white/45 bg-night-900/30 text-white hover:bg-white/10"
                }`}
              >
                {s.nome}
              </button>
            );
          })}
        </div>
        <div role="radiogroup" aria-label="Cor da letra" className="flex gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
          {CORES_TEXTO.map((c) => {
            const ativo = c.cor === texto.cor;
            return (
              <button key={c.cor} type="button" role="radio" aria-checked={ativo} aria-label={c.nome} onClick={() => mudar({ cor: c.cor })} className="foco-claro grid size-11 shrink-0 place-items-center rounded-full">
                <span
                  aria-hidden="true"
                  style={{ background: c.cor }}
                  className={`block rounded-full border-2 border-white transition-[width,height] duration-150 motion-reduce:transition-none ${ativo ? "size-8" : "size-6"}`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
