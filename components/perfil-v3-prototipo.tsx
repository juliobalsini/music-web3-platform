"use client";
/* eslint-disable @next/next/no-img-element -- protótipo com fotos de demonstração locais (sem otimizador, cota). */

import {
  CameraIcon as Camera,
  ChartBarIcon as Numeros,
  CheckIcon as Check,
  GearSixIcon as Cog,
  InfoIcon as Info,
  PencilSimpleIcon as Lapis,
  PlayIcon as Play,
  PlusIcon as Mais,
  ShareNetworkIcon as Compartilhar,
  UserCircleIcon as UserRound,
  UserPlusIcon as Seguir,
  XIcon as X,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { CapaArte } from "@/components/capa";
import { ChipStatus } from "@/components/ds";
import { Interruptor, MenuMais, Prateleira, Trilho } from "@/components/ds/interativos";
import { IconeRede, LinhaPessoas, LinksRedes } from "@/components/perfil-linhas";
import { reconhecerLink, type LinkPerfil } from "@/lib/perfil/links";
import type { PessoaLinha } from "@/lib/perfil/publico";

/**
 * Protótipo do "Seu perfil" v3 (#428, fatia 1 = checkpoint de design): página corrida, sem abas, igual para visitante
 * e dono; o dono ganha "Editar perfil" e "Seus números". Toda a gestão (⋯ das faixas, destaques, story de bio,
 * ajustes do artista, o que falta) só existe no modo Editar. Só dados de demonstração; nada grava.
 */

export type VerPerfil = "visitante" | "dono" | "editar" | "menu";

const FOTO_LIA = "/demo/artista-lia.svg";
const FOTO_MARE = "/demo/artista-mare.svg";
const p = (nome: string, foto: string | null = null, apoio?: string): PessoaLinha => ({ id: `demo-${nome}`, nome, foto, apoio });

const FAIXAS = [
  { titulo: "Madrugada no Convés", dur: "3:42" },
  { titulo: "Sinal âmbar", dur: "4:05" },
  { titulo: "Fio de prata", dur: "2:58" },
  { titulo: "Maré de domingo", dur: "3:21" },
];
const PLAYLISTS = [
  { titulo: "Noite em Recife", apoio: "9 faixas" },
  { titulo: "Café com chuva", apoio: "12 faixas" },
  { titulo: "Estrada de terra", apoio: "18 faixas" },
];
const CURTIDAS = [
  { titulo: "Indie do Sul", apoio: "Ondas do Sul" },
  { titulo: "Bossa pra hoje", apoio: "Clara Sintonia" },
  { titulo: "Domingo lento", apoio: "Jô Prates" },
];
const DESTAQUES = ["Estúdio", "Turnê", "Bastidores", "Ao vivo"];
const FAS = [p("Clara Sintonia"), p("Rafa M."), p("Jô Prates"), p("Ana Lu"), p("Téo")];
const PREFERIDOS = [p("Maré Alta", FOTO_MARE), p("Duo Vitrola"), p("Nina Farol"), p("Quarto Azul")];
const SEGUINDO = [p("Maré Alta", FOTO_MARE), p("Clara Sintonia"), p("Seu Bento"), p("Lume"), p("Bia Costa")];
const GENEROS = ["MPB", "Folk", "Bossa nova", "Indie"];
const MOODS = ["Calmo", "Noturno", "Saudade", "Festa", "Foco"];
const LINKS: LinkPerfil[] = [
  reconhecerLink("@lianorte")!,
  reconhecerLink("https://open.spotify.com/artist/demo")!,
  reconhecerLink("https://www.youtube.com/@LiaNorte")!,
];

/** Linha de capas quadradas (playlists). */
function LinhaCapas({ titulo, itens }: { titulo: string; itens: { titulo: string; apoio: string }[] }) {
  return (
    <Prateleira titulo={titulo} total={itens.length}>
      <Trilho visiveis={2.6}>
        {itens.map((c) => (
          <li key={c.titulo} className="snap-start">
            <a href="#playlist" className="foco-claro flex flex-col gap-1.5 rounded-xl">
              <CapaArte title={c.titulo} className="aspect-square h-auto w-full rounded-xl" />
              <span className="truncate text-sm font-semibold">{c.titulo}</span>
              <span className="-mt-1.5 truncate text-xs text-[var(--ds-texto-2)]">{c.apoio}</span>
            </a>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Aviso discreto de salvamento automático: "Salvando…" e depois "Salvo", que some sozinho. */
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

/** No modo Editar, o texto ganha sublinhado tracejado e lápis (como na #405); fora dele, texto puro. */
function Editavel({ editando, rotulo, children }: { editando: boolean; rotulo: string; children: ReactNode }) {
  if (!editando) return <>{children}</>;
  return (
    <button type="button" className="foco-claro inline-flex max-w-full items-baseline gap-1.5 rounded-lg text-left underline decoration-current/40 decoration-dashed underline-offset-4">
      <span className="min-w-0"><span className="sr-only">Editar {rotulo}: </span>{children}</span>
      <Lapis aria-hidden="true" className="size-4 shrink-0 self-center opacity-70" />
    </button>
  );
}

const botao = "foco-claro inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors";
const botaoSecundario = `${botao} bg-[var(--ds-surface)] text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]`;

/** Gaveta do menu como ficará (só a parte da conta): tocar na foto abre "Seu perfil"; "Seus números" abre o painel. */
function MenuPrevia() {
  const item = "foco-claro flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-tinta/10";
  return (
    <div className="fixed inset-0 z-40" data-testid="menu-previa">
      <div aria-hidden="true" className="absolute inset-0 bg-black/60" />
      <aside aria-label="Menu" className="absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col gap-4 bg-fundo-2 p-4 pt-[4.25rem] shadow-2xl">
        <Link href="/prototipo/perfil-v3?ver=dono" className="foco-claro flex items-center gap-3 rounded-2xl p-2 hover:bg-tinta/10">
          <img src={FOTO_LIA} alt="" width={56} height={56} className="size-14 rounded-full object-cover" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-bold">Lia Norte</span>
            <span className="text-sm font-semibold text-brand">Ver seu perfil</span>
          </span>
        </Link>
        <nav aria-label="Conta" className="flex flex-col">
          <Link href="/prototipo/perfil-v3?ver=dono" className={item}><UserRound className="size-5 text-brand" aria-hidden="true" />Seu perfil</Link>
          <Link href="/prototipo/numeros" className={item}><Numeros className="size-5 text-brand" aria-hidden="true" />Seus números</Link>
          <Link href="/ajustes" className={item}><Cog className="size-5 text-brand" aria-hidden="true" />Configurações</Link>
        </nav>
      </aside>
    </div>
  );
}

export function PerfilV3Prototipo({ ver }: { ver: VerPerfil }) {
  const dono = ver !== "visitante";
  const [editando, setEditando] = useState(ver === "editar");
  const [destaques, setDestaques] = useState(DESTAQUES);
  const [primeira, setPrimeira] = useState(0);
  const [faixas, setFaixas] = useState(FAIXAS);
  const [storyBio, setStoryBio] = useState(true);
  const [moods, setMoods] = useState(["Calmo", "Noturno"]);
  const [seguindo, setSeguindo] = useState(false);
  const { estado, salvar } = useSalvo();
  const ordem = [faixas[primeira], ...faixas.filter((_, i) => i !== primeira)].filter(Boolean);

  return (
    <>
      {/* Topo: foto de ponta a ponta, nome e cidade sobre a foto. */}
      <div className="relative -mx-6 -mt-10 aspect-[4/3] max-h-[60vh] w-[calc(100%+3rem)] overflow-hidden bg-[var(--ds-surface-2)] sm:mx-0 sm:mt-0 sm:w-full sm:rounded-2xl">
        <img src={FOTO_LIA} alt="" width={800} height={600} fetchPriority="high" className="size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        {editando && (
          <button type="button" aria-label="Trocar foto" className="foco-claro absolute top-14 right-3 flex size-11 items-center justify-center rounded-full bg-black/55 text-white">
            <Camera aria-hidden="true" className="size-5" />
          </button>
        )}
        <div className="absolute inset-x-4 bottom-4 text-white">
          <h1 translate="no" className="text-balance text-3xl font-bold drop-shadow">
            <Editavel editando={editando} rotulo="nome">Lia Norte</Editavel>
          </h1>
          <p className="mt-1 text-sm text-white/85">
            <Editavel editando={editando} rotulo="cidade e país">Recife, Brasil</Editavel>
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-pretty text-lg leading-snug">
          <Editavel editando={editando} rotulo="frase">Canções de porto, violão e voz para ouvir devagar.</Editavel>
        </p>
        {/* Prova social: uma linha, só o que existir. */}
        <p data-testid="prova-social" className="text-sm text-[var(--ds-texto-2)] tabular-nums">1,2 mil ouvintes no mês · em 14 playlists</p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!dono && (
            <button type="button" aria-pressed={seguindo} onClick={() => setSeguindo((s) => !s)} className={`${botao} ${seguindo ? "bg-[var(--ds-surface)] text-[var(--ds-texto)]" : "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]"}`}>
              {seguindo ? <Check aria-hidden="true" className="size-4" /> : <Seguir aria-hidden="true" className="size-4" />}
              {seguindo ? "Seguindo" : "Seguir"}
            </button>
          )}
          {dono && !editando && (
            <button type="button" data-testid="editar-perfil" onClick={() => setEditando(true)} className={botaoSecundario}>Editar perfil</button>
          )}
          {dono && editando && (
            <button type="button" data-testid="pronto" onClick={() => setEditando(false)} className={`${botao} bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]`}>Pronto</button>
          )}
          {!editando && (
            <>
              <button type="button" aria-label="Tocar Lia Norte, começando por Ouça primeiro" className={botaoSecundario}>
                <Play aria-hidden="true" weight="fill" className="size-4" />Tocar
              </button>
              <button type="button" aria-label="Compartilhar perfil" className="foco-claro flex size-11 items-center justify-center rounded-full bg-[var(--ds-surface)] hover:bg-[var(--ds-surface-2)]">
                <Compartilhar aria-hidden="true" className="size-5" />
              </button>
            </>
          )}
          {dono && !editando && (
            <Link href="/prototipo/numeros" data-testid="seus-numeros" className="foco-claro ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]">
              <Numeros aria-hidden="true" className="size-4" />Seus números
            </Link>
          )}
        </div>
        {editando ? (
          <ul aria-label="Redes" className="flex flex-wrap gap-2" data-testid="links-edicao">
            {LINKS.map((l) => (
              <li key={l.url} className="flex size-12 items-center justify-center rounded-full bg-[var(--ds-surface)]">
                <IconeRede rede={l.rede} className="size-6" />
              </li>
            ))}
            <li>
              <button type="button" aria-label="Adicionar link" className="foco-claro flex size-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--ds-destaque)] text-brand">
                <Mais aria-hidden="true" weight="bold" className="size-5" />
              </button>
            </li>
          </ul>
        ) : (
          <LinksRedes links={LINKS} />
        )}
      </div>

      {editando && (
        <section aria-label="O que falta no perfil" data-testid="faltas" className="flex items-center gap-2">
          <button type="button" aria-label="Adicionar sobre" className="foco-claro flex size-11 items-center justify-center rounded-full border-2 border-dashed border-[var(--ds-borda)] text-[var(--ds-texto-2)]">
            <Info aria-hidden="true" className="size-5" />
          </button>
          <span className="text-sm text-[var(--ds-texto-2)]">Falta: sobre</span>
        </section>
      )}

      {editando && (
        <section aria-labelledby="ajustes-artista" data-testid="ajustes-artista" className="flex flex-col gap-1 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] py-2">
          <h2 id="ajustes-artista" className="px-4 pt-2 text-lg font-bold">Como artista</h2>
          <div className="flex min-h-12 items-center justify-between gap-3 px-4">
            <span className="text-[var(--ds-texto-2)]">Nome artístico</span>
            <Editavel editando rotulo="nome artístico"><span className="font-semibold">Lia Norte</span></Editavel>
          </div>
          <fieldset className="flex flex-col gap-2 px-4 py-2">
            <legend className="mb-2 text-[var(--ds-texto-2)]">Moods</legend>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => {
                const on = moods.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setMoods((x) => (on ? x.filter((y) => y !== m) : [...x, m])); salvar(); }}
                    className={`foco-claro min-h-11 rounded-full px-4 text-sm font-semibold ${on ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface-2)] text-[var(--ds-texto)]"}`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Interruptor titulo="Story de bio" apoio="Sua frase e foto como story fixo." ligado={storyBio} aoMudar={(v) => { setStoryBio(v); salvar(); }} testId="story-bio" />
        </section>
      )}

      {/* Faixas (artista): "Ouça primeiro" no início. */}
      <section aria-labelledby="faixas" data-testid="secao-faixas" className="flex flex-col gap-2">
        <h2 id="faixas" className="text-lg font-bold">Faixas</h2>
        <ol className="flex flex-col">
          {ordem.map((f, i) => (
            <li key={f.titulo} className="flex min-h-16 items-center gap-3 py-1">
              <a href="#tocar" className="foco-claro flex min-w-0 flex-1 items-center gap-3 rounded-lg">
                <CapaArte title={f.titulo} className={i === 0 ? "size-16 rounded-lg" : "size-12 rounded-md"} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">{f.titulo}</span>
                  {i === 0 ? (
                    <span className="mt-0.5"><ChipStatus tom="destaque">Ouça primeiro</ChipStatus></span>
                  ) : (
                    <span className="text-sm text-[var(--ds-texto-2)] tabular-nums">{f.dur}</span>
                  )}
                </span>
              </a>
              {editando && (
                <MenuMais
                  rotulo={`Ações de ${f.titulo}`}
                  itens={[
                    { rotulo: "Editar", aoEscolher: () => {} },
                    ...(i === 0 ? [] : [{ rotulo: "Ouça primeiro", aoEscolher: () => { setPrimeira(faixas.indexOf(f)); salvar(); } }]),
                    { rotulo: "Apagar", perigo: true, aoEscolher: () => { setFaixas((x) => x.filter((y) => y !== f)); setPrimeira(0); salvar(); } },
                  ]}
                />
              )}
            </li>
          ))}
        </ol>
      </section>

      <LinhaCapas titulo="Playlists" itens={PLAYLISTS} />

      {/* Destaques: stories fixados em bolinhas; no modo Editar, fixar e tirar. */}
      <Prateleira titulo="Destaques" total={destaques.length} data-testid="destaques">
        <Trilho>
          {editando && (
            <li className="w-[4.5rem] shrink-0 snap-start">
              <button type="button" className="foco-claro flex w-full flex-col items-center gap-1.5 rounded-xl text-center">
                <span className="flex size-16 items-center justify-center rounded-full border-2 border-dashed border-[var(--ds-destaque)] text-brand">
                  <Mais aria-hidden="true" weight="bold" className="size-6" />
                </span>
                <span className="text-xs font-semibold">Fixar</span>
              </button>
            </li>
          )}
          {destaques.map((d) => (
            <li key={d} className="relative w-[4.5rem] shrink-0 snap-start">
              <a href="#story" className="foco-claro flex flex-col items-center gap-1.5 rounded-xl text-center">
                <span className="rounded-full p-0.5 ring-2 ring-[var(--ds-borda)]">
                  <CapaArte title={d} redonda className="size-[3.75rem]" />
                </span>
                <span className="w-full truncate text-xs font-semibold">{d}</span>
              </a>
              {editando && (
                <button
                  type="button"
                  aria-label={`Tirar ${d} dos destaques`}
                  onClick={() => { setDestaques((x) => x.filter((y) => y !== d)); salvar(); }}
                  className="foco-claro absolute -top-1 right-0 flex size-7 items-center justify-center rounded-full bg-[var(--ds-surface-2)] text-[var(--ds-texto)] shadow-md after:absolute after:-inset-2"
                >
                  <X aria-hidden="true" weight="bold" className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </Trilho>
      </Prateleira>

      <LinhaPessoas titulo="Fãs" pessoas={FAS} testId="fas" />
      <LinhaPessoas titulo="Artistas que curte" pessoas={PREFERIDOS} testId="artistas-que-curte" />
      <LinhaCapas titulo="Playlists que curte" itens={CURTIDAS} />
      <section aria-labelledby="generos" className="flex flex-col gap-2">
        <h2 id="generos" className="text-lg font-bold">Gêneros que curte</h2>
        <ul className="flex flex-wrap gap-2">
          {GENEROS.map((g) => <li key={g}><ChipStatus>{g}</ChipStatus></li>)}
        </ul>
      </section>
      <LinhaPessoas titulo="Seguindo" pessoas={SEGUINDO} testId="seguindo" />

      {ver === "menu" && <MenuPrevia />}

      {editando && (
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
