"use client";

import { AlignCenter, AlignLeft, AlignRight, Check, Highlighter, ImagePlus, Music, Palette, Sticker, Trash2, User, Wand2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Folha, PainelCompartilharAlvo } from "@/components/story-paineis";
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
  figurinhaNova,
  FUNDOS,
  fundoDaCapa,
  fonteCanvas,
  fotoInicial,
  gestoDoisDedos,
  girarIndice,
  LARGURA,
  limitarEscala,
  MAX_FOTO_ORIGINAL_BYTES,
  montarBloco,
  NOME_ESTILO_FIGURINHA,
  naLixeira,
  outraVariante,
  PADDING_DESTAQUE,
  proximoEstiloFigurinha,
  resumoDosTextos,
  seloNovo,
  tamanhoSelo,
  tamanhoFigurinha,
  textoExibido,
  type FaixaDoEditor,
  type FigurinhaMusica,
  type FiltroId,
  type FotoStory,
  type SeloStory,
  type TextoStory,
} from "@/lib/stories/editor";
import { FIGURINHAS } from "@/lib/stories/moderacao";
import { MAX_TEXTO } from "@/lib/stories/rules";

import { carregarFontes, exportarWebp, familias, medirCom } from "./exportar";
import { carregarCapa, desenharFigurinha, desenharSelo, fonteSelo, type CapaCarregada, type ParteFigurinha } from "./figurinha";
import { SeletorMusica } from "./seletor-musica";

type Ponto = { x: number; y: number };
/** Alvo do gesto: id de um texto ou a foto. */
const FOTO = "foto";
const MUSICA = "musica";
const SELO = "selo:";
type FotoNoEditor = FotoStory & { imagem: HTMLImageElement };
type Gesto = {
  alvo: string | null;
  ponteiros: Map<number, Ponto>;
  inicio: Map<number, Ponto>;
  base: { x: number; y: number; escala: number; rotacao: number };
  movido: boolean;
};

const ICONE_ALINHAR = {
  center: AlignCenter,
  left: AlignLeft,
  right: AlignRight,
} as const;
const NOME_ALINHAR = {
  center: "centro",
  left: "esquerda",
  right: "direita",
} as const;
const botaoTopo =
  "foco-claro flex size-11 items-center justify-center rounded-full bg-night-900/45 text-white backdrop-blur-sm transition-colors duration-150 hover:bg-night-900/65";
/** Ícone solto sobre o canvas, branco com sombra suave (estilo Instagram). */
const botaoFlutuante =
  "foco-claro flex size-11 items-center justify-center rounded-full text-white [filter:drop-shadow(0_1px_3px_rgb(0_0_0/0.55))] transition-transform duration-150 hover:scale-110 motion-reduce:transition-none";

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

/** Selo da marca na tela: o mesmo desenho do canvas de exportação. Tocar alterna contorno/cheio. */
function SeloNaTela({ selo, sans, onKeyDown }: { selo: SeloStory; sans: string; onKeyDown: (e: React.KeyboardEvent) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { largura, altura } = tamanhoSelo(medirCom(fonteSelo(sans))(selo.texto));
  const { texto, variante } = selo;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.width = largura + 16;
    c.height = altura + 16;
    ctx.translate(c.width / 2, c.height / 2);
    desenharSelo(ctx, { texto, variante }, sans);
  }, [texto, variante, sans, largura, altura]);
  return (
    <div
      className="absolute"
      style={{
        left: selo.x,
        top: selo.y,
        transform: `rotate(${selo.rotacao}rad) scale(${selo.escala})`,
      }}
    >
      <div
        data-selo-id={selo.id}
        role="button"
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label={`Figurinha: ${selo.texto}${selo.variante === "cheio" ? ", cheia" : ""}; tocar troca o estilo`}
        className="absolute cursor-grab rounded-full outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
        style={{
          left: -largura / 2,
          top: -altura / 2,
          width: largura,
          height: altura,
        }}
      >
        <canvas
          ref={ref}
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: -8,
            top: -8,
            width: largura + 16,
            height: altura + 16,
          }}
        />
      </div>
    </div>
  );
}

/** Figurinha de música na tela: o mesmo desenho do canvas de exportação (o vinil gira na tela, exceto com menos animação). */
function FigurinhaNaTela({ figurinha, capa, sans }: { figurinha: FigurinhaMusica; capa: CapaCarregada; sans: string }) {
  const { largura, altura } = tamanhoFigurinha(figurinha.estilo);
  const vinil = figurinha.estilo === "vinil";
  const camadas: ParteFigurinha[] = vinil ? ["disco", "rotulo"] : ["tudo"];
  return (
    <div
      className="absolute"
      style={{
        left: figurinha.x,
        top: figurinha.y,
        transform: `rotate(${figurinha.rotacao}rad) scale(${figurinha.escala})`,
      }}
    >
      <div
        data-musica=""
        role="button"
        tabIndex={0}
        aria-label={`Música: ${figurinha.faixa.title}, ${figurinha.faixa.artistName}. Estilo ${NOME_ESTILO_FIGURINHA[figurinha.estilo]}; tocar troca o estilo`}
        className="absolute cursor-grab rounded-[40px] outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
        style={{
          left: -largura / 2,
          top: -altura / 2,
          width: largura,
          height: altura,
        }}
      >
        {camadas.map((parte) => (
          <CamadaFigurinha key={`${figurinha.estilo}-${parte}`} figurinha={figurinha} capa={capa} sans={sans} parte={parte} />
        ))}
      </div>
    </div>
  );
}

function CamadaFigurinha({ figurinha, capa, sans, parte }: { figurinha: FigurinhaMusica; capa: CapaCarregada; sans: string; parte: ParteFigurinha }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { largura, altura } = tamanhoFigurinha(figurinha.estilo);
  const { estilo, faixa } = figurinha;
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    // Margem para a sombra; o canvas fica centrado na caixa.
    c.width = largura + 160;
    c.height = altura + 160;
    ctx.translate(c.width / 2, c.height / 2);
    desenharFigurinha(ctx, estilo, faixa, capa, sans, parte);
  }, [estilo, faixa, capa, sans, parte, largura, altura]);
  // O disco gira em torno do próprio centro (220 px abaixo do topo da caixa).
  const origem = parte === "disco" ? { transformOrigin: `${largura / 2 + 80}px ${220 + 80}px` } : undefined;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute ${parte === "disco" ? "animate-[spin_6s_linear_infinite] motion-reduce:animate-none" : ""}`}
      style={{
        left: -80,
        top: -80,
        width: largura + 160,
        height: altura + 160,
        ...origem,
      }}
    />
  );
}

/**
 * Editor de story em tela cheia (#249, fatias 1 e 2): deslizar troca o fundo; tocar cria texto; arrastar move;
 * dois dedos escalam e giram; soltar na lixeira apaga. A foto da galeria tem os mesmos gestos e 5 filtros. "Publicar" desenha o palco num WebP 1080 × 1920 e usa
 * a mesma API de antes (`POST /api/stories` + upload assinado).
 */
export function EditorStory({ teste = false, faixas = [] }: { teste?: boolean; faixas?: readonly FaixaDoEditor[] }) {
  const router = useRouter();
  const palco = useRef<HTMLDivElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const [k, setK] = useState(0);
  const [fam, setFam] = useState<{ sans: string; mono: string } | null>(null);
  const [fundoIdx, setFundoIdx] = useState(0);
  const [textos, setTextos] = useState<TextoStory[]>([]);
  const [foto, setFoto] = useState<FotoNoEditor | null>(null);
  const seletor = useRef<HTMLInputElement>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [lixeira, setLixeira] = useState<"oculta" | "visivel" | "ativa">("oculta");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [publicado, setPublicado] = useState<{
    id: string;
    aviso: string;
  } | null>(null);
  const [figurinha, setFigurinha] = useState<FigurinhaMusica | null>(null);
  const [capa, setCapa] = useState<CapaCarregada | null>(null);
  const [seletorAberto, setSeletorAberto] = useState(false);
  const [selos, setSelos] = useState<SeloStory[]>([]);
  const [selosAbertos, setSelosAbertos] = useState(false);
  const [compartilhar, setCompartilhar] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  // Com música, o fundo "Cor da capa" entra no fim da lista.
  const fundos = useMemo(() => (capa ? [...FUNDOS, fundoDaCapa(capa.cores)] : FUNDOS), [capa]);
  const fundo = fundos[fundoIdx % fundos.length];
  const atual = textos.find((t) => t.id === editando) ?? null;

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

  async function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    if (!arquivo.type.startsWith("image/") || arquivo.size > MAX_FOTO_ORIGINAL_BYTES) return setErro("Escolha uma foto (até 30 MB).");
    try {
      const imagem = await carregarImagem(arquivo);
      setFoto({
        ...fotoInicial(imagem.naturalWidth, imagem.naturalHeight),
        imagem,
      });
    } catch {
      setErro("Não consegui abrir essa foto. Tente outra.");
    }
  }

  const blocos = useMemo(() => {
    if (!fam) return new Map<string, ReturnType<typeof montarBloco> & { fonte: string }>();
    return new Map(
      textos.map((t) => {
        const fonte = fonteCanvas(t.estilo, fam);
        return [
          t.id,
          {
            ...montarBloco(textoExibido(t), t.alinhamento, medirCom(fonte)),
            fonte,
          },
        ];
      }),
    );
  }, [textos, fam]);

  function mudar(id: string, parcial: Partial<TextoStory>) {
    setTextos((ts) => ts.map((t) => (t.id === id ? { ...t, ...parcial } : t)));
  }

  function novoTexto(x = LARGURA / 2, y = ALTURA / 2) {
    const id = crypto.randomUUID();
    setTextos((ts) => [
      ...ts,
      {
        id,
        texto: "",
        x,
        y,
        escala: 1,
        rotacao: 0,
        estilo: "classica",
        cor: "#ffffff",
        alinhamento: "center",
        destaque: false,
      },
    ]);
    setEditando(id);
  }

  function concluirEdicao() {
    setTextos((ts) => ts.filter((t) => t.texto.trim()));
    setEditando(null);
  }

  function trocarFundo(delta: number) {
    setFundoIdx((i) => girarIndice(i % fundos.length, delta, fundos.length));
  }

  function noPalco(e: React.PointerEvent): Ponto {
    const r = palco.current!.getBoundingClientRect();
    const escala = k || 1;
    return {
      x: (e.clientX - r.left) / escala,
      y: (e.clientY - r.top) / escala,
    };
  }

  function tirarMusica() {
    setFigurinha(null);
    setCapa(null);
    setFundoIdx((i) => (i >= FUNDOS.length ? 0 : i));
  }

  async function escolherMusica(faixa: FaixaDoEditor, inicio: number) {
    setSeletorAberto(false);
    const c = await carregarCapa(faixa);
    setCapa(c);
    setFigurinha((f) => (f ? { ...f, faixa, inicio } : figurinhaNova(faixa, inicio)));
    // Sem foto, o fundo passa a ser a cor da capa (deslizar volta aos outros).
    if (!foto) setFundoIdx(FUNDOS.length);
  }

  /** Alternativa aos gestos para teclado: setas movem, + e − escalam, Delete tira (foto ou música). */
  function adicionarSelo(texto: string) {
    setSelosAbertos(false);
    setSelos((ss) => [...ss, seloNovo(crypto.randomUUID(), texto, ss.length)]);
  }

  function trocarSelo(alvo: string) {
    const id = alvo.slice(SELO.length);
    setSelos((ss) => ss.map((x) => (x.id === id ? { ...x, variante: outraVariante(x.variante) } : x)));
  }

  function tirarSelo(alvo: string) {
    const id = alvo.slice(SELO.length);
    setSelos((ss) => ss.filter((x) => x.id !== id));
  }

  function teclaNoItem(alvo: string) {
    return (e: React.KeyboardEvent) => {
      const item = itemDo(alvo);
      if (!item) return;
      const passo = e.shiftKey ? 120 : 40;
      const setas: Record<string, [number, number]> = {
        ArrowLeft: [-passo, 0],
        ArrowRight: [passo, 0],
        ArrowUp: [0, -passo],
        ArrowDown: [0, passo],
      };
      if (setas[e.key])
        mover(alvo, {
          x: item.x + setas[e.key][0],
          y: item.y + setas[e.key][1],
        });
      else if (e.key === "+" || e.key === "=") mover(alvo, { escala: limitarEscala(item.escala * 1.1) });
      else if (e.key === "-") mover(alvo, { escala: limitarEscala(item.escala / 1.1) });
      else if ((e.key === "Delete" || e.key === "Backspace") && alvo === FOTO) setFoto(null);
      else if ((e.key === "Delete" || e.key === "Backspace") && alvo.startsWith(SELO)) tirarSelo(alvo);
      else if (e.key === "Delete" || e.key === "Backspace") tirarMusica();
      else if (alvo.startsWith(SELO) && (e.key === "Enter" || e.key === " ")) trocarSelo(alvo);
      else if (alvo === MUSICA && (e.key === "Enter" || e.key === " ")) setFigurinha((f) => (f ? { ...f, estilo: proximoEstiloFigurinha(f.estilo) } : f));
      else return;
      e.preventDefault();
    };
  }

  function itemDo(alvo: string | null): { x: number; y: number; escala: number; rotacao: number } | null {
    if (!alvo) return null;
    if (alvo === FOTO) return foto;
    if (alvo === MUSICA) return figurinha;
    if (alvo.startsWith(SELO)) return selos.find((x) => x.id === alvo.slice(SELO.length)) ?? null;
    return textos.find((x) => x.id === alvo) ?? null;
  }

  function mover(alvo: string, parcial: { x?: number; y?: number; escala?: number; rotacao?: number }) {
    if (alvo === FOTO) setFoto((f) => (f ? { ...f, ...parcial } : f));
    else if (alvo === MUSICA) setFigurinha((f) => (f ? { ...f, ...parcial } : f));
    else if (alvo.startsWith(SELO)) setSelos((ss) => ss.map((x) => (x.id === alvo.slice(SELO.length) ? { ...x, ...parcial } : x)));
    else mudar(alvo, parcial);
  }

  function rebasear(g: Gesto) {
    g.inicio = new Map(g.ponteiros);
    const t = itemDo(g.alvo);
    if (t) g.base = { x: t.x, y: t.y, escala: t.escala, rotacao: t.rotacao };
  }

  function aoPressionar(e: React.PointerEvent<HTMLDivElement>) {
    if (editando || publicado || seletorAberto || selosAbertos) return;
    const p = noPalco(e);
    const g = gesto.current;
    if (g) {
      // Segundo dedo (em qualquer lugar do palco) entra no gesto do texto.
      if (!g.alvo || g.ponteiros.size >= 2) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      g.ponteiros.set(e.pointerId, p);
      g.movido = true;
      rebasear(g);
      return;
    }
    const el = e.target as HTMLElement;
    const selo = el.closest<HTMLElement>("[data-selo-id]")?.dataset.seloId;
    const alvo =
      el.closest<HTMLElement>("[data-texto-id]")?.dataset.textoId ??
      (selo ? SELO + selo : null) ??
      (el.closest("[data-musica]") ? MUSICA : el.closest("[data-foto]") ? FOTO : null);
    const t = itemDo(alvo);
    e.currentTarget.setPointerCapture(e.pointerId);
    gesto.current = {
      alvo,
      ponteiros: new Map([[e.pointerId, p]]),
      inicio: new Map([[e.pointerId, p]]),
      base: t ? { x: t.x, y: t.y, escala: t.escala, rotacao: t.rotacao } : { x: 0, y: 0, escala: 1, rotacao: 0 },
      movido: false,
    };
  }

  function aoMover(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || !g.ponteiros.has(e.pointerId)) return;
    const p = noPalco(e);
    g.ponteiros.set(e.pointerId, p);
    if (!g.alvo) return;
    const ids = [...g.ponteiros.keys()];
    if (ids.length === 2) {
      const ini = ids.map((i) => g.inicio.get(i)!) as [Ponto, Ponto];
      const agora = ids.map((i) => g.ponteiros.get(i)!) as [Ponto, Ponto];
      const { escala, rotacao } = gestoDoisDedos(ini, agora, g.base);
      const meio = (a: [Ponto, Ponto]) => ({
        x: (a[0].x + a[1].x) / 2,
        y: (a[0].y + a[1].y) / 2,
      });
      const m0 = meio(ini);
      const m1 = meio(agora);
      mover(g.alvo, {
        escala,
        rotacao,
        x: g.base.x + m1.x - m0.x,
        y: g.base.y + m1.y - m0.y,
      });
      return;
    }
    const p0 = g.inicio.get(e.pointerId);
    if (!p0) return;
    const dx = p.x - p0.x;
    const dy = p.y - p0.y;
    if (!g.movido && Math.hypot(dx, dy) < 12) return;
    g.movido = true;
    mover(g.alvo, { x: g.base.x + dx, y: g.base.y + dy });
    setLixeira(naLixeira(p.y) ? "ativa" : "visivel");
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
    const dx = p.x - p0.x;
    const dy = p.y - p0.y;
    if (g.alvo?.startsWith(SELO)) {
      if (!g.movido) trocarSelo(g.alvo);
      else if (naLixeira(p.y)) tirarSelo(g.alvo);
      return;
    }
    if (g.alvo === MUSICA) {
      // Tocar na figurinha troca o estilo (cartão, barra, vinil); soltar na lixeira tira a música.
      if (!g.movido) setFigurinha((f) => (f ? { ...f, estilo: proximoEstiloFigurinha(f.estilo) } : f));
      else if (naLixeira(p.y)) tirarMusica();
      return;
    }
    if (g.alvo === FOTO) {
      // Tocar na foto escreve por cima (como no palco vazio); soltar na lixeira tira a foto.
      if (!g.movido) novoTexto(p.x, Math.min(p.y, ALTURA * 0.8));
      else if (naLixeira(p.y)) setFoto(null);
      return;
    }
    if (g.alvo) {
      if (!g.movido) setEditando(g.alvo);
      else if (naLixeira(p.y)) setTextos((ts) => ts.filter((t) => t.id !== g.alvo));
      return;
    }
    if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.5) trocarFundo(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 20) novoTexto(p.x, Math.min(p.y, ALTURA * 0.8));
  }

  function aoCancelar(e: React.PointerEvent<HTMLDivElement>) {
    gesto.current?.ponteiros.delete(e.pointerId);
    if (!gesto.current?.ponteiros.size) {
      gesto.current = null;
      setLixeira("oculta");
    }
  }

  function fechar() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  async function publicar() {
    setEnviando(true);
    setErro(null);
    try {
      let arquivo: File;
      try {
        arquivo = await exportarWebp(fundo, textos, foto, figurinha && capa ? { figurinha, capa } : null, selos);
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
          trackId: figurinha?.faixa.id ?? null,
          clipStart: figurinha ? figurinha.inicio : null,
          image: { contentType: arquivo.type, size: arquivo.size },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErro(typeof j.error === "string" ? j.error : "Não foi possível publicar agora.");
      let aviso = "";
      if (j.imageUploadUrl) {
        const st = await fetch(j.imageUploadUrl, {
          method: "PUT",
          headers: { "Content-Type": j.imageContentType },
          body: arquivo,
        })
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

  return (
    <div
      className="tema-escuro fixed inset-0 z-[60] flex items-center justify-center bg-night-900 text-white"
      data-testid="editor-story"
      data-pronto={fam && k > 0 ? "1" : undefined}
    >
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
            <div
              className="absolute"
              style={{
                left: foto.x,
                top: foto.y,
                transform: `rotate(${foto.rotacao}rad) scale(${foto.escala})`,
              }}
            >
              <FotoCanvas
                imagem={foto.imagem}
                lado={1440}
                role="img"
                aria-label="Sua foto (setas movem, + e − mudam o tamanho, Delete tira)"
                tabIndex={0}
                onKeyDown={teclaNoItem(FOTO)}
                data-foto=""
                className="absolute max-w-none cursor-grab outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
                style={{
                  left: -foto.largura / 2,
                  top: -foto.altura / 2,
                  width: foto.largura,
                  height: foto.altura,
                  filter: filtroCss(foto.filtro),
                }}
              />
            </div>
          )}
          {figurinha && capa && fam && (
            <div onKeyDown={teclaNoItem(MUSICA)}>
              <FigurinhaNaTela figurinha={figurinha} capa={capa} sans={fam.sans} />
            </div>
          )}
          {fam && selos.map((x) => <SeloNaTela key={x.id} selo={x} sans={fam.sans} onKeyDown={teclaNoItem(SELO + x.id)} />)}
          {textos.map((t) => {
            const b = blocos.get(t.id);
            if (!b || t.id === editando) return null;
            const passo = b.altura / Math.max(1, b.linhas.length);
            return (
              <div
                key={t.id}
                className="absolute"
                style={{
                  left: t.x,
                  top: t.y,
                  transform: `rotate(${t.rotacao}rad) scale(${t.escala})`,
                }}
              >
                <div
                  data-texto-id={t.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Editar texto: ${t.texto}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setEditando(t.id);
                    }
                  }}
                  className="absolute cursor-grab rounded-lg outline-offset-8 focus-visible:outline-[6px] focus-visible:outline-white"
                  style={{
                    left: -b.largura / 2,
                    top: -b.altura / 2,
                    width: b.largura,
                    height: b.altura,
                    font: b.fonte,
                  }}
                >
                  {b.linhas.map((l, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="absolute whitespace-pre"
                      style={{
                        left: l.x + b.largura / 2 - (t.destaque ? PADDING_DESTAQUE.x : 0),
                        top: l.y + b.altura / 2 - (t.destaque ? PADDING_DESTAQUE.y : 0),
                        lineHeight: `${passo}px`,
                        color: t.destaque ? corSobre(t.cor) : t.cor,
                        background: t.destaque && l.texto ? t.cor : undefined,
                        padding: t.destaque ? `${PADDING_DESTAQUE.y}px ${PADDING_DESTAQUE.x}px` : undefined,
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
        {!editando && !publicado && !seletorAberto && !selosAbertos && lixeira === "oculta" && (
          <>
            <div className="absolute top-0 left-0 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]" onPointerDown={(e) => e.stopPropagation()}>
              <button type="button" onClick={fechar} aria-label="Fechar" className={botaoFlutuante}>
                <X className="size-7" aria-hidden="true" />
              </button>
            </div>
            <div className="absolute top-0 right-0 flex flex-col items-center gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]" onPointerDown={(e) => e.stopPropagation()}>
              <button type="button" onClick={() => novoTexto()} aria-label="Adicionar texto" className={`${botaoFlutuante} text-xl font-black`}>
                Aa
              </button>
              <button type="button" onClick={() => setSelosAbertos(true)} aria-label="Adicionar figurinha" aria-haspopup="dialog" className={botaoFlutuante}>
                <Sticker className="size-6" aria-hidden="true" />
              </button>
              {faixas.length > 0 && (
                <button type="button" onClick={() => setSeletorAberto(true)} aria-label={figurinha ? "Trocar música" : "Adicionar música"} className={botaoFlutuante}>
                  <Music className="size-6" aria-hidden="true" />
                </button>
              )}
              <button type="button" onClick={() => seletor.current?.click()} aria-label={foto ? "Trocar foto" : "Adicionar foto"} className={botaoFlutuante}>
                <ImagePlus className="size-6" aria-hidden="true" />
              </button>
              {foto ? (
                <button type="button" onClick={() => setFiltrosAbertos((v) => !v)} aria-pressed={filtrosAbertos} aria-label="Filtros da foto" className={botaoFlutuante}>
                  <Wand2 className="size-6" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={() => trocarFundo(1)} aria-label={`Trocar fundo (agora: ${fundo.nome})`} className={botaoFlutuante}>
                  <Palette className="size-6" aria-hidden="true" />
                </button>
              )}
            </div>
          </>
        )}

        {/* Lixeira enquanto arrasta um texto. */}
        {lixeira !== "oculta" && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[14%] items-center justify-center">
            <span
              className={`flex size-14 items-center justify-center rounded-full border-2 transition-transform duration-150 motion-reduce:transition-none ${
                lixeira === "ativa" ? "scale-125 border-white bg-[var(--ds-erro)] text-night-900" : "border-white/80 bg-night-900/50 text-white"
              }`}
            >
              <Trash2 className="size-6" />
            </span>
          </div>
        )}

        {/* Base: pílula "Seu story" para publicar. */}
        {!editando && !publicado && !seletorAberto && !selosAbertos && lixeira === "oculta" && (
          <div
            className={`absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] ${
              foto && filtrosAbertos ? "bg-gradient-to-t from-night-900/95 via-night-900/75 to-transparent pt-20" : ""
            }`}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {erro && (
              <div className="w-full rounded-xl bg-night-900/75 p-2">
                <Mensagem tipo="erro">{erro}</Mensagem>
              </div>
            )}
            {foto && filtrosAbertos && <LinhaFiltros foto={foto} escolher={(filtro) => setFoto((f) => (f ? { ...f, filtro } : f))} />}
            <button
              type="button"
              onClick={publicar}
              disabled={enviando}
              aria-label={enviando ? "Publicando…" : "Publicar seu story"}
              className="foco-claro inline-flex min-h-12 items-center gap-2 rounded-full bg-white py-1 pr-5 pl-1 font-bold text-night-900 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6)] transition-transform duration-150 hover:scale-[1.03] disabled:opacity-70 disabled:hover:scale-100 motion-reduce:transition-none"
            >
              <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-brand text-sobre-destaque">
                <User className="size-5" />
              </span>
              <span aria-hidden="true">{enviando ? "Publicando…" : "Seu story"}</span>
            </button>
          </div>
        )}

        {seletorAberto && (
          <SeletorMusica
            faixas={faixas}
            inicial={figurinha ? { faixa: figurinha.faixa, inicio: figurinha.inicio } : null}
            escolher={escolherMusica}
            fechar={() => setSeletorAberto(false)}
          />
        )}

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

        {selosAbertos && (
          <Folha titulo="Figurinhas" onFechar={() => setSelosAbertos(false)}>
            <ul className="flex flex-wrap gap-3" aria-label="Figurinhas da radioOn">
              {FIGURINHAS.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    onClick={() => adicionarSelo(f)}
                    className="foco-claro min-h-12 rounded-full border-2 border-brand px-5 text-lg font-black text-brand hover:bg-brand/10"
                  >
                    {f}
                  </button>
                </li>
              ))}
            </ul>
          </Folha>
        )}

        {atual && <PainelTexto texto={atual} mudar={(p) => mudar(atual.id, p)} concluir={concluirEdicao} fam={fam} />}

        {publicado && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-publicado"
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night-900/75 p-8 text-center backdrop-blur-sm"
          >
            <p id="story-publicado" className="text-2xl font-bold">
              Story publicado
            </p>
            {publicado.aviso && <Mensagem>{publicado.aviso}</Mensagem>}
            <button
              type="button"
              onClick={() => setCompartilhar(true)}
              className="foco-claro inline-flex min-h-12 items-center rounded-full bg-brand px-6 font-bold text-sobre-destaque"
            >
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
                setTextos([]);
                setFoto(null);
                setSelos([]);
                setCompartilhar(false);
                tirarMusica();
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

/** Edição do texto: digitar, estilo, alinhamento, destaque e cor (tamanho, posição e giro são por gesto no palco). */
function PainelTexto({
  texto,
  mudar,
  concluir,
  fam,
}: {
  texto: TextoStory;
  mudar: (p: Partial<TextoStory>) => void;
  concluir: () => void;
  fam: { sans: string; mono: string } | null;
}) {
  const campo = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    campo.current?.focus();
  }, []);
  const estilo = estiloDe(texto.estilo);
  const IconeAlinhar = ICONE_ALINHAR[texto.alinhamento];
  const proximoEstilo = ESTILOS[(ESTILOS.findIndex((e) => e.id === texto.estilo) + 1) % ESTILOS.length];
  const proximoAlinhamento = ALINHAMENTOS[(ALINHAMENTOS.indexOf(texto.alinhamento) + 1) % ALINHAMENTOS.length];
  const familia = fam ? (estilo.mono ? fam.mono : fam.sans) : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editar texto"
      className="absolute inset-0 flex flex-col bg-night-900/85"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) concluir();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") concluir();
      }}
    >
      <div className="flex items-center justify-between gap-2 p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <span aria-hidden="true" />
        <button type="button" onClick={concluir} className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 font-bold text-night-900">
          <Check className="size-5" aria-hidden="true" /> Pronto
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center px-6" onPointerDown={(e) => e.target === e.currentTarget && concluir()}>
        <textarea
          ref={campo}
          value={texto.texto}
          onChange={(e) => mudar({ texto: e.target.value.slice(0, MAX_TEXTO) })}
          rows={3}
          aria-label="Texto do story"
          placeholder="Escreva…"
          className="field-sizing-content max-h-[50%] w-full resize-none rounded-lg bg-transparent px-3 py-1 text-[1.75rem] leading-tight placeholder:text-white/55 focus:outline-none focus-visible:outline-2 focus-visible:outline-white/40"
          style={{
            fontFamily: familia,
            fontWeight: estilo.peso,
            textTransform: estilo.caixaAlta ? "uppercase" : undefined,
            textAlign: texto.alinhamento,
            color: texto.destaque ? corSobre(texto.cor) : texto.cor,
            background: texto.destaque ? texto.cor : undefined,
          }}
        />
      </div>

      <div className="flex items-center justify-center gap-2 px-4">
        <button
          type="button"
          onClick={() => mudar({ estilo: proximoEstilo.id })}
          aria-label={`Letra: ${estilo.nome}. Trocar para ${proximoEstilo.nome}`}
          className={`${botaoTopo} w-auto px-4 text-sm`}
          style={{ fontFamily: familia, fontWeight: estilo.peso }}
        >
          {estilo.nome}
        </button>
        <button
          type="button"
          onClick={() => mudar({ alinhamento: proximoAlinhamento })}
          aria-label={`Alinhamento: ${NOME_ALINHAR[texto.alinhamento]}. Trocar para ${NOME_ALINHAR[proximoAlinhamento]}`}
          className={botaoTopo}
        >
          <IconeAlinhar className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => mudar({ destaque: !texto.destaque })}
          aria-pressed={texto.destaque}
          aria-label="Fundo de destaque"
          className={`${botaoTopo} ${texto.destaque ? "!bg-white !text-night-900" : ""}`}
        >
          <Highlighter className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div role="radiogroup" aria-label="Cor do texto" className="flex justify-center gap-3 px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {CORES_TEXTO.map((c) => (
          <button
            key={c.cor}
            type="button"
            role="radio"
            aria-checked={texto.cor === c.cor}
            aria-label={c.nome}
            onClick={() => mudar({ cor: c.cor })}
            className="foco-claro flex size-11 items-center justify-center rounded-full"
          >
            <span
              aria-hidden="true"
              className={`block size-8 rounded-full border-2 transition-transform duration-150 ${texto.cor === c.cor ? "scale-110 border-white" : "border-white/60"}`}
              style={{ background: c.cor }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
