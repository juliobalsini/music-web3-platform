"use client";
/* eslint-disable @next/next/no-img-element -- protótipo com fotos de demonstração locais (sem otimizador, cota). */

import {
  CheckIcon as Check,
  DotsSixVerticalIcon as Arrastar,
  GlobeIcon as Globe,
  InstagramLogoIcon as Instagram,
  PencilSimpleIcon as Lapis,
  PlayIcon as Play,
  SoundcloudLogoIcon as Soundcloud,
  SpotifyLogoIcon as Spotify,
  TiktokLogoIcon as Tiktok,
  XIcon as X,
  YoutubeLogoIcon as Youtube,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode, type SVGProps } from "react";

import { CapaArte } from "@/components/capa";
import { ChipStatus } from "@/components/ds";
import { Abas, Interruptor, Prateleira, Trilho } from "@/components/ds/interativos";
import { adicionarLink, MAX_LINKS, moverLink, reconhecerLink, ROTULO_REDE, type LinkPerfil, type RedeLink } from "@/lib/perfil/links";

/**
 * Protótipo do Perfil v2 (#405, fatia 1 = checkpoint de design): perfil público por aba em carrosséis de fotos e capas,
 * edição no próprio perfil (tocar para editar, salvamento automático) e links inteligentes. Só dados de demonstração;
 * nada grava. Depois do "aprovado" do Julio, as peças vão para `app/perfil/[id]` com dados reais.
 */

/** Bandcamp não existe no Phosphor: forma da marca (Simple Icons, CC0) no mesmo tamanho dos outros ícones. */
function Bandcamp(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M0 18.75l7.437-13.5H24l-7.438 13.5H0z" />
    </svg>
  );
}
const ICONE: Record<RedeLink, Icon | typeof Bandcamp> = {
  instagram: Instagram,
  youtube: Youtube,
  spotify: Spotify,
  tiktok: Tiktok,
  soundcloud: Soundcloud,
  bandcamp: Bandcamp,
  site: Globe,
};
function IconeRede({ rede, className }: { rede: RedeLink; className: string }) {
  const I = ICONE[rede];
  return <I aria-hidden="true" className={className} />;
}

export type Pessoa = { nome: string; foto?: string; apoio?: string };
type Capa = { titulo: string; apoio?: string };

export const FOTO_LIA = "/demo/artista-lia.svg";
export const FOTO_MARE = "/demo/artista-mare.svg";
const ARTISTAS: Pessoa[] = [{ nome: "Maré Alta", foto: FOTO_MARE }, { nome: "Duo Vitrola" }, { nome: "Nina Farol" }, { nome: "Quarto Azul" }, { nome: "Seu Bento" }, { nome: "Lume" }];
const PESSOAS: Pessoa[] = [{ nome: "Clara Sintonia" }, { nome: "Rafa M." }, { nome: "Jô Prates" }, { nome: "Ana Lu" }, { nome: "Téo" }, { nome: "Bia Costa" }];
const TOP5: Capa[] = [
  { titulo: "Madrugada no Convés", apoio: "Lia Norte" },
  { titulo: "Faróis", apoio: "Maré Alta" },
  { titulo: "Vitrola azul", apoio: "Duo Vitrola" },
  { titulo: "Porto sem pressa", apoio: "Maré Alta" },
  { titulo: "Sinal âmbar", apoio: "Lia Norte" },
];
const FAIXAS: Capa[] = [{ titulo: "Madrugada no Convés" }, { titulo: "Sinal âmbar" }, { titulo: "Fio de prata" }, { titulo: "Maré de domingo" }];
const PLAYLISTS: Capa[] = [
  { titulo: "Café com chuva", apoio: "12 faixas" },
  { titulo: "Estrada de terra", apoio: "18 faixas" },
  { titulo: "Noite em Recife", apoio: "9 faixas" },
  { titulo: "Pra focar", apoio: "22 faixas" },
];
const CURTIDAS: Capa[] = [
  { titulo: "Indie do Sul", apoio: "Ondas do Sul" },
  { titulo: "Bossa pra hoje", apoio: "Clara Sintonia" },
  { titulo: "Rádio do Bairro", apoio: "Rádio do Bairro" },
  { titulo: "Domingo lento", apoio: "Jô Prates" },
];
const GENEROS = ["MPB", "Folk", "Bossa nova", "Indie"];
const LINKS_INICIAIS: LinkPerfil[] = [
  reconhecerLink("@lianorte")!,
  reconhecerLink("https://open.spotify.com/artist/demo")!,
  reconhecerLink("https://www.youtube.com/@LiaNorte")!,
  reconhecerLink("lianorte.bandcamp.com")!,
];

type Aba = "ouvinte" | "artista" | "playlister";
const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "ouvinte", rotulo: "Ouvinte" },
  { id: "artista", rotulo: "Artista" },
  { id: "playlister", rotulo: "Playlister" },
];

export function Rosto({ p, tamanho = "size-20" }: { p: Pessoa; tamanho?: string }) {
  return p.foto ? (
    <img src={p.foto} alt="" width={80} height={80} className={`${tamanho} rounded-full bg-[var(--ds-surface-2)] object-cover`} />
  ) : (
    <CapaArte title={p.nome} redonda className={tamanho} />
  );
}

/** Linha de fotos redondas com o nome embaixo. */
export function LinhaPessoas({ titulo, pessoas }: { titulo: string; pessoas: Pessoa[] }) {
  return (
    <Prateleira titulo={titulo} total={pessoas.length}>
      <Trilho>
        {pessoas.map((p) => (
          <li key={p.nome} className="w-20 shrink-0 snap-start">
            <a href="#perfil" className="foco-claro flex flex-col items-center gap-1.5 rounded-xl text-center">
              <Rosto p={p} />
              <span className="w-full truncate text-xs font-semibold">{p.nome}</span>
              {p.apoio && <span className="-mt-1 text-xs font-bold text-brand tabular-nums">{p.apoio}</span>}
            </a>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Linha de capas quadradas; `numerar` põe a posição sobre a capa (Top 5). */
function LinhaCapas({ titulo, itens, numerar = false }: { titulo: string; itens: Capa[]; numerar?: boolean }) {
  return (
    <Prateleira titulo={titulo} total={itens.length}>
      <Trilho visiveis={2.6}>
        {itens.map((c, i) => (
          <li key={c.titulo} className="snap-start">
            <a href="#tocar" className="foco-claro group flex flex-col gap-1.5 rounded-xl">
              <span className="relative block">
                <CapaArte title={c.titulo} className="aspect-square h-auto w-full rounded-xl" />
                {numerar && (
                  <span aria-hidden="true" className="absolute bottom-1.5 left-2 text-4xl font-black leading-none text-white drop-shadow-[0_2px_6px_rgb(0_0_0/0.6)] tabular-nums">
                    {i + 1}
                  </span>
                )}
                <span aria-hidden="true" className="absolute right-2 bottom-2 hidden size-9 items-center justify-center rounded-full bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)] shadow-md group-hover:flex">
                  <Play weight="fill" className="size-4" />
                </span>
              </span>
              <span className="truncate text-sm font-semibold">{numerar ? <span className="sr-only">{i + 1}. </span> : null}{c.titulo}</span>
              {c.apoio && <span className="-mt-1.5 truncate text-xs text-[var(--ds-texto-2)]">{c.apoio}</span>}
            </a>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Indicação discreta de salvamento automático: "Salvando…" e depois "Salvo", que some sozinho. */
function useSalvo() {
  const [estado, setEstado] = useState<"" | "salvando" | "salvo">("");
  const t = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  function salvar() {
    t.current.forEach(clearTimeout);
    setEstado("salvando");
    t.current = [setTimeout(() => setEstado("salvo"), 500), setTimeout(() => setEstado(""), 2200)];
  }
  return { estado, salvar };
}

/** Texto que vira campo ao tocar (só para o dono). Enter ou sair do campo salva; Esc desfaz. */
function Editavel({
  valor,
  rotulo,
  aoSalvar,
  dono,
  multilinha = false,
  className = "",
  vazio,
  children,
}: {
  valor: string;
  rotulo: string;
  aoSalvar: (v: string) => void;
  dono: boolean;
  multilinha?: boolean;
  className?: string;
  vazio: string;
  children?: (v: string) => ReactNode;
}) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(valor);
  if (!dono) return <>{children ? children(valor) : <span className={className}>{valor}</span>}</>;
  if (editando) {
    const fechar = (gravar: boolean) => {
      setEditando(false);
      if (gravar && rascunho.trim() !== valor) aoSalvar(rascunho.trim());
      else setRascunho(valor);
    };
    const comum = {
      "aria-label": rotulo,
      autoFocus: true,
      value: rascunho,
      onBlur: () => fechar(true),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Escape") fechar(false);
        if (e.key === "Enter" && !(multilinha && e.shiftKey)) {
          e.preventDefault();
          fechar(true);
        }
      },
      className: `w-full rounded-lg bg-[var(--ds-surface)] px-2 py-1 outline-2 outline-offset-0 outline-[var(--ds-destaque)] ${className}`,
    };
    return multilinha ? (
      <textarea {...comum} rows={3} onChange={(e) => setRascunho(e.target.value)} />
    ) : (
      <input {...comum} name={rotulo} autoComplete="off" onChange={(e) => setRascunho(e.target.value)} />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setEditando(true)}
      aria-label={`${rotulo}: ${valor || vazio}. Tocar para editar`}
      className={`foco-claro group inline-flex max-w-full items-baseline gap-1.5 rounded-lg text-left decoration-[var(--ds-borda)] decoration-dashed underline-offset-4 hover:underline ${className}`}
    >
      <span className={valor ? "" : "text-[var(--ds-texto-2)]"}>{valor || vazio}</span>
      <Lapis aria-hidden="true" className="size-4 shrink-0 self-center opacity-60 group-hover:opacity-100" />
    </button>
  );
}

/** Ícones grandes das redes (visitante) ou editor de links (dono). */
function Links({ dono, links, aoMudar }: { dono: boolean; links: LinkPerfil[]; aoMudar: (l: LinkPerfil[]) => void }) {
  const [entrada, setEntrada] = useState("");
  const [arrastando, setArrastando] = useState<number | null>(null);
  const previa = entrada.trim() ? reconhecerLink(entrada) : null;
  const cheio = links.length >= MAX_LINKS;
  if (!dono)
    return (
      <ul aria-label="Redes" className="flex flex-wrap gap-2" data-testid="links-perfil">
        {links.map((l) => (
          <li key={l.url}>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${ROTULO_REDE[l.rede]}: ${l.rotulo}`}
              className="foco-claro flex size-12 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] transition-colors hover:bg-[var(--ds-surface-2)]"
            >
              <IconeRede rede={l.rede} className="size-6" />
            </a>
          </li>
        ))}
      </ul>
    );
  function adicionar() {
    if (!previa) return;
    aoMudar(adicionarLink(links, previa));
    setEntrada("");
  }
  return (
    <section aria-label="Links" className="flex flex-col gap-2" data-testid="editor-links">
      <ul className="flex flex-col gap-1">
        {links.map((l, i) => (
          <li
            key={l.url}
            draggable
            onDragStart={() => setArrastando(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (arrastando !== null) aoMudar(moverLink(links, arrastando, i));
              setArrastando(null);
            }}
            className={`flex min-h-12 items-center gap-3 rounded-xl bg-[var(--ds-surface)] pr-1 pl-1 ${arrastando === i ? "opacity-50" : ""}`}
          >
            <button
              type="button"
              aria-label={`Mover ${l.rotulo} (setas para cima e para baixo)`}
              onKeyDown={(e) => {
                const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
                if (!d) return;
                e.preventDefault();
                aoMudar(moverLink(links, i, i + d));
              }}
              className="foco-claro flex size-11 cursor-grab items-center justify-center rounded-lg text-[var(--ds-texto-2)]"
            >
              <Arrastar className="size-5" aria-hidden="true" />
            </button>
            <IconeRede rede={l.rede} className="size-6 shrink-0" />
            <span className="min-w-0 flex-1 truncate font-semibold">{l.rotulo}</span>
            <button
              type="button"
              aria-label={`Tirar ${l.rotulo}`}
              onClick={() => aoMudar(links.filter((_, j) => j !== i))}
              className="foco-claro flex size-11 items-center justify-center rounded-full text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {!cheio && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            adicionar();
          }}
          className="flex min-h-12 items-center gap-2 rounded-xl border border-dashed border-[var(--ds-borda)] pl-3 focus-within:border-solid focus-within:border-[var(--ds-destaque)]"
        >
          {previa ? <IconeRede rede={previa.rede} className="size-6 shrink-0 text-brand" /> : <Globe aria-hidden="true" className="size-6 shrink-0 text-[var(--ds-texto-2)]" />}
          <input
            name="link"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-label="Adicionar link"
            placeholder="Adicionar link ou @…"
            value={entrada}
            onChange={(e) => setEntrada(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-3 placeholder:text-[var(--ds-texto-2)] focus-visible:outline-none"
          />
          {previa && (
            <button type="submit" aria-label={`Adicionar ${ROTULO_REDE[previa.rede]} ${previa.rotulo}`} className="foco-claro mr-1 min-h-10 shrink-0 rounded-full bg-[var(--ds-destaque)] px-4 text-sm font-bold text-[var(--ds-sobre-destaque)]">
              {previa.rotulo.length > 14 ? "Adicionar" : previa.rotulo}
            </button>
          )}
        </form>
      )}
      <p aria-live="polite" className="sr-only">
        {previa ? `${ROTULO_REDE[previa.rede]} reconhecido: ${previa.rotulo}` : ""}
      </p>
    </section>
  );
}

export function PerfilV2Prototipo({ dono, abaInicial }: { dono: boolean; abaInicial: Aba }) {
  const [aba, setAba] = useState<Aba>(abaInicial);
  const [nome, setNome] = useState("Lia Norte");
  const [frase, setFrase] = useState("Canções de porto, violão e voz para ouvir devagar.");
  const [local, setLocal] = useState("Recife, Brasil");
  const [links, setLinks] = useState(LINKS_INICIAIS);
  const [ouvintePublico, setOuvintePublico] = useState(true);
  const { estado, salvar } = useSalvo();
  const com = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    salvar();
  };

  return (
    <>
      <div className="relative -mx-6 -mt-10 aspect-[4/3] max-h-[60vh] w-[calc(100%+3rem)] overflow-hidden bg-[var(--ds-surface-2)] sm:mx-0 sm:mt-0 sm:w-full sm:rounded-2xl">
        <img src={FOTO_LIA} alt="" className="size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute inset-x-4 bottom-4 text-white">
          {dono ? (
            <h1 className="text-3xl font-bold drop-shadow">
              <Editavel dono rotulo="Nome" valor={nome} vazio="Seu nome" aoSalvar={com(setNome)} />
            </h1>
          ) : (
            <h1 translate="no" className="text-balance text-3xl font-bold drop-shadow">{nome}</h1>
          )}
          <p className="mt-1 text-sm text-white/85">
            <Editavel dono={dono} rotulo="Cidade e país" valor={local} vazio="Cidade, país" aoSalvar={com(setLocal)} />
          </p>
        </div>
      </div>

      <p className="text-pretty text-[var(--ds-texto)]">
        <Editavel dono={dono} multilinha rotulo="Frase" valor={frase} vazio="Uma frase sobre você" aoSalvar={com(setFrase)} />
      </p>

      <Links dono={dono} links={links} aoMudar={com(setLinks)} />

      {dono && (
        <div className="-mx-4 rounded-[var(--ds-raio)] bg-[var(--ds-surface)]">
          <Interruptor
            titulo="Mostrar meu perfil de ouvinte"
            apoio="Desligado, ninguém vê seus artistas, músicas e gêneros."
            ligado={ouvintePublico}
            aoMudar={com(setOuvintePublico)}
            testId="mostrar-ouvinte"
          />
        </div>
      )}

      <Abas rotulo="Identidades do perfil" valor={aba} aoMudar={setAba} opcoes={ABAS} />

      <div hidden={aba !== "artista"} data-testid="painel-artista" className="flex flex-col gap-6">
        <LinhaCapas titulo="Faixas" itens={FAIXAS} />
        <LinhaPessoas titulo="Fãs" pessoas={PESSOAS} />
        <LinhaPessoas titulo="Artistas que segue" pessoas={ARTISTAS.slice(0, 5)} />
        <LinhaCapas titulo="Playlists que curte" itens={CURTIDAS} />
      </div>
      <div hidden={aba !== "ouvinte"} data-testid="painel-ouvinte" className="flex flex-col gap-6">
        {ouvintePublico || dono ? (
          <>
            <LinhaPessoas titulo="Artistas preferidos" pessoas={ARTISTAS} />
            <LinhaCapas titulo="Mais tocadas" itens={TOP5} numerar />
            <LinhaPessoas titulo="Seguindo" pessoas={[...PESSOAS.slice(0, 3), ...ARTISTAS.slice(0, 3)]} />
            <section aria-label="Gêneros" className="flex flex-col gap-2">
              <h2 className="text-lg font-bold">Gêneros</h2>
              <ul className="flex flex-wrap gap-2">
                {GENEROS.map((g) => <li key={g}><ChipStatus>{g}</ChipStatus></li>)}
              </ul>
            </section>
          </>
        ) : null}
      </div>
      <div hidden={aba !== "playlister"} data-testid="painel-playlister" className="flex flex-col gap-6">
        <LinhaCapas titulo="Playlists" itens={PLAYLISTS} />
        <LinhaPessoas titulo="Artistas que curte" pessoas={ARTISTAS.slice(1)} />
        <LinhaPessoas titulo="Playlisters que indica" pessoas={PESSOAS.slice(0, 4)} />
        <LinhaCapas titulo="Playlists que curte" itens={CURTIDAS} />
      </div>

      {dono && (
        <p
          role="status"
          data-testid="salvo"
          className={`fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[var(--ds-surface-2)] px-3 py-1.5 text-sm font-semibold shadow-md transition-opacity duration-[var(--ds-mov)] ${estado ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          {estado === "salvo" && <Check aria-hidden="true" className="size-4 text-[var(--ds-ok)]" />}
          {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo" : ""}
        </p>
      )}
    </>
  );
}
