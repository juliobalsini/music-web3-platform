import { useId, type ReactNode, type SVGProps } from "react";

import { capaGerada } from "@/lib/radio/rules";

/**
 * Pacote de figurinhas radioOn (#387): SVG próprio, traço único e geométrico (sem contorno grosso nem carinha), na
 * paleta da marca. Figurinha é conteúdo do story (pixels iguais para quem vê, em qualquer tema), então as cores são
 * constantes que espelham os tokens (marinho, âmbar) e não `--ds-*`. Tudo é SVG puro: a mesma marcação vira imagem no
 * canvas da publicação (serializar → Image → drawImage), sem segunda implementação.
 */
export const COR = {
  marinho: "#00112a",
  marinho2: "#0b2a52",
  ambar: "#e89a3c",
  ambar2: "#f4b562",
  creme: "#fff4e6",
  vermelho: "#e5484d",
} as const;

/** Variantes de cor: tocar na figurinha alterna (escuro → claro → âmbar). */
export type Variante = "escuro" | "claro" | "ambar";
const PALETA: Record<Variante, { fundo: string; traco: string; acento: string; apoio: string }> = {
  escuro: { fundo: COR.marinho, traco: COR.creme, acento: COR.ambar, apoio: "rgba(255,244,230,0.62)" },
  claro: { fundo: COR.creme, traco: COR.marinho, acento: COR.ambar, apoio: "rgba(0,17,42,0.6)" },
  ambar: { fundo: COR.ambar, traco: COR.marinho, acento: COR.creme, apoio: "rgba(0,17,42,0.66)" },
};

const FONTE = "var(--font-geist-sans), system-ui, sans-serif";
const MONO = "var(--font-geist-mono), ui-monospace, monospace";

export type IdObjeto = "vinil" | "fone" | "cassete" | "microfone" | "onda" | "equalizador" | "nota";
export const OBJETOS: readonly { id: IdObjeto; nome: string }[] = [
  { id: "vinil", nome: "Vinil" },
  { id: "fone", nome: "Fone" },
  { id: "cassete", nome: "Cassete" },
  { id: "microfone", nome: "Microfone" },
  { id: "onda", nome: "Onda sonora" },
  { id: "equalizador", nome: "Equalizador" },
  { id: "nota", nome: "Nota" },
];

/** Desenho de cada objeto numa grade de 48 × 48, traço 2,5, pontas arredondadas; um detalhe na cor de acento. */
function Glifo({ id, traco, acento, fundo }: { id: IdObjeto; traco: string; acento: string; fundo: string }) {
  const t = { fill: "none", stroke: traco, strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (id) {
    case "vinil":
      return (
        <g>
          <circle cx="24" cy="24" r="19" {...t} />
          <circle cx="24" cy="24" r="14.5" {...t} strokeWidth={1.25} opacity={0.55} />
          <circle cx="24" cy="24" r="10.5" {...t} strokeWidth={1.25} opacity={0.55} />
          <path d="M11.5 15.5a15 15 0 0 1 8-6" {...t} strokeWidth={1.5} opacity={0.9} />
          <circle cx="24" cy="24" r="6" fill={acento} />
          <circle cx="24" cy="24" r="1.6" fill={fundo} />
        </g>
      );
    case "fone":
      return (
        <g>
          <path d="M9 30v-5a15 15 0 0 1 30 0v5" {...t} />
          <rect x="7" y="27" width="8" height="13" rx="3" fill={acento} />
          <rect x="33" y="27" width="8" height="13" rx="3" fill={acento} />
          <path d="M15 30.5h2M31 30.5h2" {...t} strokeWidth={2} />
        </g>
      );
    case "cassete":
      return (
        <g>
          <rect x="5" y="11" width="38" height="26" rx="4" {...t} />
          <rect x="13" y="17" width="22" height="9" rx="4.5" {...t} strokeWidth={1.75} />
          <circle cx="18.5" cy="21.5" r="2.4" fill={acento} />
          <circle cx="29.5" cy="21.5" r="2.4" fill={acento} />
          <path d="M14 37l2.5-5h15l2.5 5" {...t} strokeWidth={1.75} />
        </g>
      );
    case "microfone":
      return (
        <g>
          <rect x="17" y="5" width="14" height="23" rx="7" {...t} />
          <path d="M17 13h6M17 18h6M17 23h6" stroke={acento} strokeWidth={2.25} strokeLinecap="round" />
          <path d="M11 22a13 13 0 0 0 26 0" {...t} />
          <path d="M24 35v7M17 42h14" {...t} />
        </g>
      );
    case "onda":
      return (
        <g>
          {[10, 18, 30, 40, 22, 34, 14, 26, 8].map((h, i) => (
            <path key={i} d={`M${6 + i * 4.5} ${24 - h / 2}v${h}`} {...t} stroke={i === 3 ? acento : traco} strokeWidth={2.5} />
          ))}
        </g>
      );
    case "equalizador":
      return (
        <g>
          {[
            [12, 30],
            [24, 15],
            [36, 24],
          ].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} 7v34`} {...t} strokeWidth={2} opacity={0.6} />
              <rect x={x - 5} y={y - 3.5} width="10" height="7" rx="3.5" fill={acento} />
            </g>
          ))}
        </g>
      );
    case "nota":
      return (
        <g>
          <path d="M18 35V12l20-5v23" {...t} />
          <path d="M18 17l20-5" {...t} />
          <ellipse cx="13.5" cy="35" rx="5" ry="4" fill={acento} transform="rotate(-18 13.5 35)" />
          <ellipse cx="33.5" cy="30" rx="5" ry="4" fill={acento} transform="rotate(-18 33.5 30)" />
        </g>
      );
  }
}

type Base = Omit<SVGProps<SVGSVGElement>, "children"> & { variante?: Variante; rotulo?: string };

function Svg({ w, h, rotulo, children, ...resto }: { w: number; h: number; rotulo?: string; children: ReactNode } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      {...resto}
    >
      {children}
    </svg>
  );
}

/** Objeto em ladrilho 64 × 64 de cantos suaves. */
export function FigurinhaObjeto({ id, variante = "escuro", rotulo, ...resto }: Base & { id: IdObjeto }) {
  const p = PALETA[variante];
  return (
    <Svg w={64} h={64} rotulo={rotulo} {...resto}>
      <rect width="64" height="64" rx="18" fill={p.fundo} />
      <g transform="translate(8 8)">
        <Glifo id={id} traco={p.traco} acento={p.acento} fundo={p.fundo} />
      </g>
    </Svg>
  );
}

/** Barras da onda (determinísticas pela semente) — marca do player e do cartão de música. */
export function barrasDaOnda(semente: string, n: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < semente.length; i++) h = Math.imul(h ^ semente.charCodeAt(i), 16777619);
  return Array.from({ length: n }, (_, i) => {
    h = Math.imul(h ^ (h >>> 13), 1274126177) + i;
    return 0.28 + 0.72 * (((h >>> 0) % 1000) / 1000);
  });
}

function MiniOnda({ x, y, w, h, semente, cor, n = 14, progresso = 0.4, apagada }: { x: number; y: number; w: number; h: number; semente: string; cor: string; n?: number; progresso?: number; apagada: string }) {
  const passo = w / n;
  const larg = Math.max(2, passo * 0.5);
  return (
    <g>
      {barrasDaOnda(semente, n).map((v, i) => (
        <rect key={i} x={x + i * passo} y={y + (h - v * h) / 2} width={larg} height={v * h} rx={larg / 2} fill={i / n < progresso ? cor : apagada} />
      ))}
    </g>
  );
}

/** Corta o texto para caber na largura (estimativa por caractere da Geist em negrito; SVG não quebra linha). */
export function caber(texto: string, largura: number, corpo: number, fator = 0.53): string {
  const max = Math.max(4, Math.floor(largura / (corpo * fator)));
  return texto.length <= max ? texto : `${texto.slice(0, max - 1).trimEnd()}…`;
}

export type FaixaFigurinha = { titulo: string; artista: string };

/** Capa da faixa: arte gerada do título (como no app) — no app real, a capa pelo proxy quando houver. */
function Capa({ faixa, x, y, lado, raio }: { faixa: FaixaFigurinha; x: number; y: number; lado: number; raio: number }) {
  const uid = useId().replace(/:/g, "");
  const g = capaGerada(faixa.titulo);
  return (
    <g>
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={g.cor} />
          <stop offset="1" stopColor={g.cor2} />
        </linearGradient>
        <clipPath id={`c${uid}`}>
          <rect x={x} y={y} width={lado} height={lado} rx={raio} />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${uid})`}>
        <rect x={x} y={y} width={lado} height={lado} fill={`url(#g${uid})`} />
        <circle cx={x + lado * 0.78} cy={y + lado * 0.22} r={lado * 0.42} fill="rgba(255,255,255,0.14)" />
        <text x={x + lado * 0.1} y={y + lado * 0.9} fill="rgba(255,255,255,0.94)" fontFamily={FONTE} fontWeight={800} fontSize={lado * 0.5}>
          {g.letra}
        </text>
      </g>
    </g>
  );
}

function Barras({ x, yBase, altura, cor }: { x: number; yBase: number; altura: number; cor: string }) {
  const w = altura * 0.2;
  return (
    <g>
      {[0.55, 1, 0.75].map((h, i) => (
        <rect key={i} x={x + i * w * 1.7} y={yBase - altura * h} width={w} height={altura * h} rx={w / 2} fill={cor} />
      ))}
    </g>
  );
}

/** "Tocando agora" com a faixa atual do player. */
export function FigurinhaTocandoAgora({ faixa, variante = "escuro", ...resto }: Base & { faixa: FaixaFigurinha }) {
  const p = PALETA[variante];
  return (
    <Svg w={312} h={96} rotulo={`Tocando agora: ${faixa.titulo}, ${faixa.artista}`} {...resto}>
      <rect width="312" height="96" rx="24" fill={p.fundo} />
      <Capa faixa={faixa} x={14} y={14} lado={68} raio={14} />
      <Barras x={96} yBase={35} altura={13} cor={p.acento} />
      <text x={118} y={34} fill={p.acento} fontFamily={FONTE} fontWeight={700} fontSize={12} letterSpacing="0.06em">
        TOCANDO AGORA
      </text>
      <text x={96} y={58} fill={p.traco} fontFamily={FONTE} fontWeight={700} fontSize={19}>
        {caber(faixa.titulo, 200, 19)}
      </text>
      <text x={96} y={78} fill={p.apoio} fontFamily={FONTE} fontWeight={500} fontSize={14}>
        {caber(faixa.artista, 200, 14, 0.5)}
      </text>
    </Svg>
  );
}

/** Selo "Novo single": também serve como selo de lançamento em lista e página (mesmo desenho, menor). */
export function FigurinhaNovoSingle({ variante = "ambar", ...resto }: Base) {
  const p = PALETA[variante];
  const uid = useId().replace(/:/g, "");
  return (
    <Svg w={248} h={64} rotulo="Novo single" {...resto}>
      <defs>
        <clipPath id={`s${uid}`}>
          <rect width="248" height="64" rx="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#s${uid})`}>
        <rect width="248" height="64" fill={p.fundo} />
        <g transform="translate(186 -14)">
          <circle cx="46" cy="46" r="44" fill={p.traco} />
          {[36, 29, 22].map((r) => (
            <circle key={r} cx="46" cy="46" r={r} fill="none" stroke={p.fundo} strokeOpacity={0.35} strokeWidth={1.25} />
          ))}
          <circle cx="46" cy="46" r="11" fill={p.acento} />
          <circle cx="46" cy="46" r="2.5" fill={p.traco} />
        </g>
      </g>
      <text x={24} y={40.5} fill={p.traco} fontFamily={FONTE} fontWeight={800} fontSize={23} letterSpacing="-0.01em">
        Novo single
      </text>
    </Svg>
  );
}

export function FigurinhaAoVivo({ ...resto }: Base) {
  return (
    <Svg w={148} h={52} rotulo="Ao vivo" {...resto}>
      <rect width="148" height="52" rx="26" fill={COR.vermelho} />
      <circle cx="28" cy="26" r="9" fill="none" stroke={COR.creme} strokeOpacity={0.45} strokeWidth={2} />
      <circle cx="28" cy="26" r="4.5" fill={COR.creme} />
      <text x={46} y={32.5} fill={COR.creme} fontFamily={FONTE} fontWeight={800} fontSize={18} letterSpacing="0.08em">
        AO VIVO
      </text>
    </Svg>
  );
}

export function FigurinhaOucaNaRadioOn({ variante = "claro", ...resto }: Base) {
  const p = PALETA[variante];
  return (
    <Svg w={256} h={64} rotulo="Ouça na radioOn" {...resto}>
      <rect width="256" height="64" rx="32" fill={p.fundo} />
      <circle cx="32" cy="32" r="20" fill={variante === "ambar" ? COR.marinho : COR.ambar} />
      <path d="M27 23.5v17l14-8.5z" fill={variante === "ambar" ? COR.ambar : COR.marinho} />
      <text x={64} y={29} fill={p.apoio} fontFamily={FONTE} fontWeight={600} fontSize={13}>
        Ouça na
      </text>
      <text x={64} y={48} fill={p.traco} fontFamily={FONTE} fontWeight={800} fontSize={21} letterSpacing="-0.01em">
        radio<tspan fill={variante === "ambar" ? COR.creme : COR.ambar}>On</tspan>
      </text>
    </Svg>
  );
}

/** Contagem regressiva até o lançamento (dias, horas, minutos), em algarismos tabulares. */
export function FigurinhaContagem({ titulo, restante, variante = "escuro", ...resto }: Base & { titulo: string; restante: { dias: number; horas: number; min: number } }) {
  const p = PALETA[variante];
  const blocos = [
    [restante.dias, "dias"],
    [restante.horas, "horas"],
    [restante.min, "min"],
  ] as const;
  return (
    <Svg w={296} h={156} rotulo={`Lançamento de ${titulo} em ${restante.dias} dias, ${restante.horas} horas e ${restante.min} minutos`} {...resto}>
      <rect width="296" height="156" rx="26" fill={p.fundo} />
      <text x={22} y={36} fill={p.apoio} fontFamily={FONTE} fontWeight={600} fontSize={13}>
        Lançamento
      </text>
      <text x={22} y={58} fill={p.traco} fontFamily={FONTE} fontWeight={800} fontSize={19}>
        {caber(titulo, 252, 19)}
      </text>
      {blocos.map(([v, nome], i) => (
        <g key={nome} transform={`translate(${22 + i * 88} 74)`}>
          <rect width="76" height="62" rx="14" fill={variante === "escuro" ? COR.marinho2 : "rgba(0,17,42,0.08)"} />
          <text x={38} y={36} textAnchor="middle" fill={i === 0 ? p.acento : p.traco} fontFamily={MONO} fontWeight={700} fontSize={28}>
            {String(v).padStart(2, "0")}
          </text>
          <text x={38} y={53} textAnchor="middle" fill={p.apoio} fontFamily={FONTE} fontWeight={600} fontSize={11}>
            {nome}
          </text>
        </g>
      ))}
    </Svg>
  );
}

/** Enquete de 2 opções; com `votos`, mostra o resultado em barras. */
export function FigurinhaEnquete({ pergunta, opcoes, votos, variante = "claro", ...resto }: Base & { pergunta: string; opcoes: [string, string]; votos?: [number, number] }) {
  const p = PALETA[variante];
  const total = votos ? votos[0] + votos[1] || 1 : 0;
  return (
    <Svg w={296} h={176} rotulo={`Enquete: ${pergunta} ${opcoes.join(" ou ")}`} {...resto}>
      <rect width="296" height="176" rx="26" fill={p.fundo} />
      <text x={148} y={42} textAnchor="middle" fill={p.traco} fontFamily={FONTE} fontWeight={800} fontSize={19}>
        {caber(pergunta, 262, 19)}
      </text>
      {opcoes.map((o, i) => {
        const pct = votos ? Math.round((votos[i] / total) * 100) : 0;
        return (
          <g key={o} transform={`translate(20 ${64 + i * 52})`}>
            <rect width="256" height="42" rx="21" fill={variante === "escuro" ? COR.marinho2 : "rgba(0,17,42,0.08)"} />
            {votos ? <rect width={Math.max(42, 256 * (pct / 100))} height="42" rx="21" fill={p.acento} opacity={i === 0 ? 1 : 0.55} /> : null}
            <text x={20} y={27} fill={p.traco} fontFamily={FONTE} fontWeight={700} fontSize={16}>
              {caber(o, 180, 16)}
            </text>
            {votos ? (
              <text x={236} y={27} textAnchor="end" fill={p.traco} fontFamily={FONTE} fontWeight={700} fontSize={15}>
                {pct}%
              </text>
            ) : null}
          </g>
        );
      })}
    </Svg>
  );
}

export type TamanhoCartao = "pequeno" | "medio" | "grande";

/** Cartão de música do story: capa + título + mini onda, em 3 tamanhos. */
export function CartaoMusica({ faixa, tamanho, variante = "escuro", progresso = 0.4, ...resto }: Base & { faixa: FaixaFigurinha; tamanho: TamanhoCartao; progresso?: number }) {
  const p = PALETA[variante];
  const apagada = variante === "escuro" ? "rgba(255,244,230,0.28)" : "rgba(0,17,42,0.22)";
  const rotulo = `Música: ${faixa.titulo}, ${faixa.artista}`;
  if (tamanho === "pequeno") {
    return (
      <Svg w={248} h={60} rotulo={rotulo} {...resto}>
        <rect width="248" height="60" rx="30" fill={p.fundo} />
        <Capa faixa={faixa} x={8} y={8} lado={44} raio={22} />
        <text x={62} y={27} fill={p.traco} fontFamily={FONTE} fontWeight={700} fontSize={15}>
          {caber(faixa.titulo, 116, 15)}
        </text>
        <text x={62} y={45} fill={p.apoio} fontFamily={FONTE} fontWeight={500} fontSize={12}>
          {caber(faixa.artista, 116, 12, 0.5)}
        </text>
        <MiniOnda x={186} y={20} w={46} h={20} n={7} semente={faixa.titulo} cor={p.acento} apagada={apagada} progresso={progresso} />
      </Svg>
    );
  }
  if (tamanho === "medio") {
    return (
      <Svg w={312} h={104} rotulo={rotulo} {...resto}>
        <rect width="312" height="104" rx="24" fill={p.fundo} />
        <Capa faixa={faixa} x={14} y={14} lado={76} raio={14} />
        <text x={104} y={38} fill={p.traco} fontFamily={FONTE} fontWeight={700} fontSize={17}>
          {caber(faixa.titulo, 196, 17)}
        </text>
        <text x={104} y={57} fill={p.apoio} fontFamily={FONTE} fontWeight={500} fontSize={13}>
          {caber(faixa.artista, 192, 13, 0.5)}
        </text>
        <MiniOnda x={104} y={68} w={190} h={20} n={28} semente={faixa.titulo} cor={p.acento} apagada={apagada} progresso={progresso} />
      </Svg>
    );
  }
  return (
    <Svg w={256} h={332} rotulo={rotulo} {...resto}>
      <rect width="256" height="332" rx="28" fill={p.fundo} />
      <Capa faixa={faixa} x={16} y={16} lado={224} raio={18} />
      <text x={18} y={272} fill={p.traco} fontFamily={FONTE} fontWeight={800} fontSize={20}>
        {caber(faixa.titulo, 220, 20)}
      </text>
      <text x={18} y={292} fill={p.apoio} fontFamily={FONTE} fontWeight={500} fontSize={14}>
        {caber(faixa.artista, 220, 14, 0.5)}
      </text>
      <MiniOnda x={18} y={302} w={220} h={18} n={30} semente={faixa.titulo} cor={p.acento} apagada={apagada} progresso={progresso} />
    </Svg>
  );
}
