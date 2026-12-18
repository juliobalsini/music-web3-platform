// Cena do editor de stories v3 (#443, checkpoint de design): tipos, cena inicial e os 6 modelos para artistas.
// Módulo comum (servidor e cliente); o desenho fica em components/editor-story-v3.tsx.

export type Fundo = "gradiente" | "desfocado" | "marca" | "foto";
export type EstiloMusica = 0 | 1 | 2 | 3;
export type EstiloTexto = "forte" | "limpo" | "mono" | "fino";
export type TextoCena = { t: string; estilo: EstiloTexto; x: number; y: number; tam: number; cor?: string; destaque?: boolean; alinhar?: "centro" | "esq" };
export type TipoFigurinha = "ouca" | "selo" | "novo" | "aoVivo" | "contagem" | "enquete" | "link" | "fone" | "microfone" | "vinil" | "onda" | "palheta" | "cassete";
export type FigurinhaCena = { tipo: TipoFigurinha; x: number; y: number; rot?: number; tam?: number };
export type Cena = { fundo: Fundo; musica: { estilo: EstiloMusica; x: number; y: number; escala: number; rot: number } | null; textos: TextoCena[]; figurinhas: FigurinhaCena[] };

export const FUNDOS: Fundo[] = ["gradiente", "desfocado", "marca", "foto"];
export const ROTULO_ESTILO = ["Capa", "Disco", "Mini player", "Cartão com onda"] as const;

export const CENA_INICIAL: Cena = { fundo: "gradiente", musica: { estilo: 0, x: 50, y: 46, escala: 1, rot: 0 }, textos: [], figurinhas: [] };

/** Os 6 modelos para artistas (#443 item 5): cenas prontas e editáveis. */
export const MODELOS: { id: string; nome: string; cena: Cena }[] = [
  {
    id: "lancamento",
    nome: "Lançamento",
    cena: {
      fundo: "marca",
      musica: { estilo: 0, x: 50, y: 50, escala: 0.92, rot: 0 },
      textos: [
        { t: "Novo single", estilo: "mono", x: 50, y: 13, tam: 4, cor: "#e89a3c" },
        { t: "Sexta, 00h", estilo: "fino", x: 50, y: 84, tam: 9 },
      ],
      figurinhas: [],
    },
  },
  {
    id: "tocando",
    nome: "Tocando agora",
    cena: { fundo: "desfocado", musica: { estilo: 2, x: 50, y: 56, escala: 1, rot: 0 }, textos: [{ t: "tocando agora", estilo: "mono", x: 50, y: 44, tam: 3.6 }], figurinhas: [{ tipo: "onda", x: 50, y: 30, tam: 16 }] },
  },
  {
    id: "contagem",
    nome: "Contagem regressiva",
    cena: {
      fundo: "gradiente",
      musica: { estilo: 3, x: 50, y: 70, escala: 0.9, rot: 0 },
      textos: [{ t: "Falta pouco", estilo: "forte", x: 50, y: 18, tam: 12 }],
      figurinhas: [{ tipo: "contagem", x: 50, y: 38, tam: 1 }],
    },
  },
  {
    id: "bastidores",
    nome: "Bastidores",
    cena: {
      fundo: "foto",
      musica: { estilo: 2, x: 50, y: 86, escala: 0.9, rot: 0 },
      textos: [{ t: "bastidores", estilo: "fino", x: 8, y: 12, tam: 13, alinhar: "esq" }, { t: "gravando o disco novo", estilo: "mono", x: 8, y: 20, tam: 3.2, alinhar: "esq" }],
      figurinhas: [{ tipo: "microfone", x: 84, y: 14, tam: 12 }],
    },
  },
  {
    id: "turne",
    nome: "Em turnê",
    cena: {
      fundo: "marca",
      musica: { estilo: 1, x: 70, y: 26, escala: 0.6, rot: 0 },
      textos: [
        { t: "Em\nturnê", estilo: "forte", x: 8, y: 22, tam: 16, alinhar: "esq", cor: "#e89a3c" },
        { t: "12 jan · sua cidade\n19 jan · sua cidade\n26 jan · sua cidade", estilo: "mono", x: 8, y: 62, tam: 3.4, alinhar: "esq" },
      ],
      figurinhas: [{ tipo: "ouca", x: 50, y: 86, tam: 1 }],
    },
  },
  {
    id: "obrigado",
    nome: "Obrigado",
    cena: {
      fundo: "gradiente",
      musica: { estilo: 1, x: 50, y: 64, escala: 0.7, rot: 0 },
      textos: [{ t: "obrigado", estilo: "fino", x: 50, y: 20, tam: 17 }, { t: "por cada play", estilo: "limpo", x: 50, y: 30, tam: 5 }],
      figurinhas: [],
    },
  },
];

