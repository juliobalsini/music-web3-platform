"use client";

import {
  ArrowLeft,
  AudioLines,
  Bookmark,
  CalendarHeart,
  Camera,
  Car,
  ChevronDown,
  CloudCheck,
  CloudRain,
  Disc3,
  GripVertical,
  Heart,
  HeartHandshake,
  ImagePlus,
  ListMusic,
  Moon,
  Pause,
  Play,
  Plus,
  Share2,
  SkipBack,
  SkipForward,
  SlidersVertical,
  Sun,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { CapaArte } from "@/components/capa";
import { CapaVinil } from "@/components/capa-vinil";
import { Abas, Ajuda } from "@/components/ds/interativos";
import { alturasDaOnda, BarraEtapas, GrupoChips, OndaArquivo, PreviaCartao, PreviaNaRadio, type OpcaoChip } from "@/components/envio/partes";
import { botao } from "@/components/ui";
import { CLIMAS, GENEROS, type ClimaId, type GeneroId } from "@/lib/radio/generos";

/**
 * Checkpoint de design da #386 (fora de produção): telas novas de Enviar música em 4 etapas, editor de playlist
 * inline e player cheio com vinil atrás da capa. Dados fictícios e nada é gravado; serve para os prints e a aprovação.
 */

export type Tela386 = "envio" | "playlist" | "player";
export type Params386 = { tela: Tela386 | null; etapa: number; modo: "single" | "album"; vazio: boolean; tocando: boolean };

const ARTISTA = "Lia Monteverde";
const ARQUIVO = "noite-em-santa-teresa_master-final.wav";
const titulo = (arquivo: string) =>
  arquivo
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+(master|final|mix|v\d+)\b/gi, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

const ICONE_CLIMA: Record<ClimaId, OpcaoChip<ClimaId>["Icone"]> = { madrugada: Moon, estrada: Car, foco: Target, chuva: CloudRain, pista: Disc3, domingo: Sun };
const CLIMAS_CHIP = CLIMAS.map((c) => ({ ...c, Icone: ICONE_CLIMA[c.id] }));
const GENEROS_VISIVEIS = 10;

export function Prototipo386({ inicial }: { inicial: Params386 }) {
  if (inicial.tela === "envio") return <Envio inicial={inicial} />;
  if (inicial.tela === "playlist") return <EditorPlaylist386 />;
  if (inicial.tela === "player") return <Player386 inicial={inicial.tocando} />;
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold">Protótipos da #386</h1>
      <ul className="flex flex-col gap-2">
        {[
          ["?tela=envio", "Enviar música (4 etapas)"],
          ["?tela=envio&modo=album", "Enviar álbum ou EP"],
          ["?tela=playlist", "Editor de playlist"],
          ["?tela=player", "Player com vinil"],
        ].map(([href, nome]) => (
          <li key={href}>
            <Link href={href} className="flex min-h-11 items-center rounded-lg bg-[var(--ds-surface)] px-4 font-semibold">{nome}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

/* ───────────────────────────── Enviar música ───────────────────────────── */

type FaixaAlbum = { id: string; arquivo: string; titulo: string; duracao: number };
const FAIXAS_EP: FaixaAlbum[] = [
  { id: "a", arquivo: "01-santa-teresa.wav", titulo: "Santa Teresa", duracao: 222 },
  { id: "b", arquivo: "02-bonde-das-onze.wav", titulo: "Bonde das onze", duracao: 187 },
  { id: "c", arquivo: "03-ladeira-v2.wav", titulo: "Ladeira", duracao: 245 },
  { id: "d", arquivo: "04-quando-a-luz-acende.wav", titulo: "Quando a luz acende", duracao: 201 },
];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Envio({ inicial }: { inicial: Params386 }) {
  const [etapa, setEtapa] = useState(inicial.etapa);
  const [modo, setModo] = useState(inicial.modo);
  const [temArquivo, setTemArquivo] = useState(!inicial.vazio);
  const [nome, setNome] = useState(inicial.modo === "album" ? "Bonde das onze" : titulo(ARQUIVO));
  const [faixas, setFaixas] = useState(FAIXAS_EP);
  const [genero, setGenero] = useState<GeneroId | null>("mpb");
  const [clima, setClima] = useState<ClimaId | null>("madrugada");
  const [todosGeneros, setTodosGeneros] = useState(false);
  const [direitos, setDireitos] = useState(false);
  const album = modo === "album";
  const duracao = album ? faixas.reduce((s, f) => s + f.duracao, 0) : 222;
  const ultima = etapa === 3;
  const podeSeguir = etapa === 0 ? temArquivo && nome.trim().length > 0 : ultima ? direitos : true;
  const generos = todosGeneros ? GENEROS : GENEROS.slice(0, GENEROS_VISIVEIS);

  const TITULOS = [album ? "Faixas do lançamento" : "Escolha o áudio", "Capa", "Detalhes", "Direitos"];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pb-40 pt-3 md:max-w-3xl md:px-8 md:pt-8" data-testid="envio-etapas">
      <div className="flex items-center gap-2">
        <Link href="/prototipo/386" aria-label="Fechar o envio" className="-ml-2 flex size-11 items-center justify-center rounded-full hover:bg-[var(--ds-surface)]">
          <X className="size-6" aria-hidden="true" />
        </Link>
        <p className="min-w-0 flex-1 truncate font-semibold">{album ? "Novo álbum ou EP" : "Nova faixa"}</p>
        <p role="status" className="flex items-center gap-1.5 text-xs text-[var(--ds-texto-2)]">
          <CloudCheck className="size-4" aria-hidden="true" /> Rascunho salvo
        </p>
      </div>

      <BarraEtapas atual={etapa} />

      <h1 className="text-2xl font-semibold text-balance">{TITULOS[etapa]}</h1>

      {etapa === 0 && (
        <div className="flex flex-col gap-6">
          <Abas
            rotulo="Tipo de envio"
            opcoes={[{ id: "single", rotulo: "Faixa" }, { id: "album", rotulo: "Álbum ou EP" }] as const}
            valor={modo}
            aoMudar={(m) => { setModo(m); setNome(m === "album" ? "Bonde das onze" : titulo(ARQUIVO)); }}
          />
          {album ? (
            <EtapaAlbum nome={nome} setNome={setNome} faixas={faixas} setFaixas={setFaixas} />
          ) : !temArquivo ? (
            <ZonaArquivo aoEscolher={() => setTemArquivo(true)} />
          ) : (
            <>
              <div className="flex flex-col gap-3 rounded-2xl bg-[var(--ds-surface)] p-4">
                <OndaArquivo alturas={alturasDaOnda(ARQUIVO)} className="h-20" />
                <div className="flex items-center gap-3">
                  <AudioLines className="size-5 shrink-0 text-[var(--ds-destaque)]" aria-hidden="true" />
                  <p className="min-w-0 flex-1 truncate text-sm">{ARQUIVO}</p>
                  <span className="text-sm font-semibold tabular-nums">{mmss(duracao)}</span>
                </div>
                <button type="button" onClick={() => setTemArquivo(false)} className="self-start rounded-lg text-sm font-semibold text-[var(--ds-destaque)] underline-offset-4 hover:underline">
                  Trocar arquivo
                </button>
              </div>
              <CampoTitulo rotulo="Título" valor={nome} aoMudar={setNome} dica="Sugerido pelo nome do arquivo" />
            </>
          )}
        </div>
      )}

      {etapa === 1 && (
        <div className="flex flex-col gap-8 md:grid md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:items-start md:gap-10">
          <div className="flex flex-col items-center gap-3">
            <div className="relative w-[min(52vw,13rem)] md:w-full">
              <CapaArte title={nome || "Sem título"} className="aspect-square h-auto w-full !rounded-2xl shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" />
              <button
                type="button"
                className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full bg-black/70 px-4 text-sm font-semibold text-white backdrop-blur-sm hover:bg-black/80"
              >
                <ImagePlus className="size-4" aria-hidden="true" /> Escolher capa
              </button>
            </div>
            <p className="text-center text-sm text-[var(--ds-texto-2)] text-pretty">Sem capa, usamos esta arte feita do título.</p>
          </div>
          <section aria-labelledby="titulo-previa" className="flex flex-col gap-4">
            <h2 id="titulo-previa" className="text-lg font-bold">Prévia</h2>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[var(--ds-texto-2)]">Na Rádio</p>
              <PreviaNaRadio titulo={nome} artista={ARTISTA} duracao={album ? faixas[0].duracao : duracao} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[var(--ds-texto-2)]">Ao compartilhar</p>
              <PreviaCartao titulo={nome} artista={ARTISTA} />
            </div>
          </section>
        </div>
      )}

      {etapa === 2 && (
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <GrupoChips legenda="Gênero" nome="genero" opcoes={generos} valor={genero} aoMudar={setGenero} />
            {!todosGeneros && (
              <button type="button" onClick={() => setTodosGeneros(true)} className="flex min-h-11 items-center gap-1 self-start rounded-lg text-sm font-semibold text-[var(--ds-destaque)]">
                Mais {GENEROS.length - GENEROS_VISIVEIS} gêneros <ChevronDown className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <GrupoChips legenda="Clima" nome="clima" opcoes={CLIMAS_CHIP} valor={clima} aoMudar={setClima} />
          <details className="group rounded-2xl bg-[var(--ds-surface)]">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold">
              <span>
                Ficha técnica <span className="font-normal text-[var(--ds-texto-2)]">· opcional</span>
              </span>
              <ChevronDown className="size-5 transition-transform duration-[var(--ds-mov)] group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="grid gap-4 px-4 pb-4 md:grid-cols-2">
              {["Compositor", "Intérpretes", "Álbum", "Selo"].map((r) => (
                <label key={r} className="flex flex-col gap-1 text-sm font-semibold text-[var(--ds-texto-2)]">
                  {r}
                  <input name={r.toLowerCase()} autoComplete="off" className="min-h-11 rounded-lg bg-tinta/10 px-3 text-base font-normal text-tinta" />
                </label>
              ))}
            </div>
          </details>
        </div>
      )}

      {etapa === 3 && (
        <div className="flex flex-col gap-6">
          <PreviaNaRadio titulo={nome} artista={ARTISTA} duracao={album ? faixas[0].duracao : duracao} />
          <p className="text-pretty">
            Publique só música sua ou com autorização de quem tem os direitos.
          </p>
          <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl bg-[var(--ds-surface)] px-4 py-3">
            <input
              type="checkbox"
              checked={direitos}
              onChange={(e) => setDireitos(e.target.checked)}
              className="size-6 shrink-0 accent-[var(--ds-destaque)]"
            />
            <span className="font-semibold">Tenho os direitos {album ? "destas faixas" : "desta faixa"}</span>
          </label>
          <Ajuda titulo="O que conta como direitos?">
            Você compôs e gravou, ou tem autorização por escrito de quem compôs, gravou e produziu. Sample sem
            liberação não vale. Se alguém reclamar com razão, a faixa sai do ar.
          </Ajuda>
        </div>
      )}

      {/* Rodapé fixo: Voltar e Continuar (Publicar na última etapa), acima da navegação. */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 border-t border-[var(--ds-borda)] bg-[var(--ds-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-md gap-3 px-4 py-3 md:max-w-3xl md:px-8">
          {etapa > 0 && (
            <button type="button" onClick={() => setEtapa(etapa - 1)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-semibold hover:bg-[var(--ds-surface)]">
              <ArrowLeft className="size-5" aria-hidden="true" /> Voltar
            </button>
          )}
          <button type="button" disabled={!podeSeguir} onClick={() => !ultima && setEtapa(etapa + 1)} className={`${botao} flex-1`}>
            {ultima ? "Publicar" : "Continuar"}
          </button>
        </div>
      </div>
    </main>
  );
}

function ZonaArquivo({ aoEscolher }: { aoEscolher: () => void }) {
  return (
    <label className="group flex min-h-64 cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-[var(--ds-borda)] px-6 text-center transition-colors duration-[var(--ds-mov-rapido)] hover:border-[var(--ds-destaque)] hover:bg-[var(--ds-surface)] has-[:focus-visible]:border-[var(--ds-destaque)]">
      <input type="file" accept="audio/*" className="sr-only" onChange={aoEscolher} onClick={(e) => { e.preventDefault(); aoEscolher(); }} />
      <span className="flex size-16 items-center justify-center rounded-full bg-[var(--ds-surface-2)] text-[var(--ds-destaque)]">
        <AudioLines className="size-8" aria-hidden="true" />
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-lg font-bold">
          <span className="hidden md:inline">Arraste o áudio aqui</span>
          <span className="md:hidden">Escolha o áudio</span>
        </span>
        <span className="text-sm text-[var(--ds-texto-2)]">
          <span className="hidden md:inline">ou clique para escolher · </span>MP3, WAV, FLAC ou M4A
        </span>
      </span>
    </label>
  );
}

function CampoTitulo({ rotulo, valor, aoMudar, dica }: { rotulo: string; valor: string; aoMudar: (v: string) => void; dica?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-[var(--ds-texto-2)]">{rotulo}</span>
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        maxLength={200}
        name="titulo"
        autoComplete="off"
        className="min-h-12 w-full border-b-2 border-[var(--ds-borda)] bg-transparent pb-1 text-xl font-semibold outline-none transition-colors focus-visible:border-[var(--ds-destaque)]"
      />
      {dica && <span className="text-xs text-[var(--ds-texto-2)]">{dica}</span>}
    </label>
  );
}

function EtapaAlbum({
  nome,
  setNome,
  faixas,
  setFaixas,
}: {
  nome: string;
  setNome: (v: string) => void;
  faixas: FaixaAlbum[];
  setFaixas: (f: FaixaAlbum[]) => void;
}) {
  const mover = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= faixas.length) return;
    const nova = [...faixas];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    setFaixas(nova);
  };
  return (
    <>
      <CampoTitulo rotulo="Nome do lançamento" valor={nome} aoMudar={setNome} />
      <section aria-labelledby="titulo-faixas-ep" className="flex flex-col gap-2">
        <h2 id="titulo-faixas-ep" className="flex items-baseline justify-between text-lg font-bold">
          Faixas <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">{faixas.length} · {mmss(faixas.reduce((s, f) => s + f.duracao, 0))}</span>
        </h2>
        <ol className="flex flex-col divide-y divide-[var(--ds-borda)] rounded-2xl bg-[var(--ds-surface)]">
          {faixas.map((f, i) => (
            <li key={f.id} className="flex items-center gap-2 py-1 pl-1 pr-3">
              <button
                type="button"
                aria-label={`Mover ${f.titulo}: setas para cima e para baixo`}
                onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); mover(i, -1); } if (e.key === "ArrowDown") { e.preventDefault(); mover(i, 1); } }}
                className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]"
              >
                <GripVertical className="size-5" aria-hidden="true" />
              </button>
              <span className="w-5 shrink-0 text-sm font-semibold tabular-nums text-[var(--ds-texto-2)]">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.titulo}</p>
                <OndaArquivo alturas={alturasDaOnda(f.arquivo, 40)} className="mt-1 h-4 max-w-40" />
              </div>
              <span className="text-sm tabular-nums text-[var(--ds-texto-2)]">{mmss(f.duracao)}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--ds-borda)] font-semibold text-[var(--ds-texto-2)] hover:border-[var(--ds-destaque)] hover:text-[var(--ds-texto)]">
          <Plus className="size-5" aria-hidden="true" /> Adicionar faixas
        </button>
      </section>
    </>
  );
}

/* ───────────────────────────── Editor de playlist ───────────────────────────── */

const FAIXAS_PLAYLIST = [
  { id: "1", titulo: "Santa Teresa", artista: "Lia Monteverde", duracao: 222 },
  { id: "2", titulo: "Vento sul", artista: "Os Caramujos", duracao: 198 },
  { id: "3", titulo: "Garoa fina", artista: "Duda Arantes", duracao: 251 },
];
const MIN_PUBLICAR = 5;

function EditorPlaylist386() {
  const [nome, setNome] = useState("Chuva no fim da tarde");
  const [descricao, setDescricao] = useState("");
  const [noTema, setNoTema] = useState(true);
  const faltam = Math.max(0, MIN_PUBLICAR - FAIXAS_PLAYLIST.length);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 pb-48 pt-4 md:max-w-3xl md:px-8 md:pt-10" data-testid="editor-386">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:gap-8">
        <div className="relative w-[min(60vw,14rem)] self-center md:w-56 md:self-auto">
          <CapaArte title={nome || "Playlist"} className="aspect-square h-auto w-full !rounded-2xl shadow-[0_16px_32px_-16px_rgb(0_0_0/0.7)]" />
          <button
            type="button"
            aria-label="Trocar capa"
            className="absolute bottom-2 right-2 flex size-11 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm hover:bg-black/80"
          >
            <Camera className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={200}
            placeholder="Nome da playlist…"
            name="titulo"
            autoComplete="off"
            aria-label="Nome da playlist"
            className="-mx-1 w-full rounded-md bg-transparent px-1 text-3xl font-bold tracking-tight text-balance outline-none placeholder:text-tinta/45 hover:bg-[var(--ds-surface)] focus-visible:bg-[var(--ds-surface)] md:text-4xl"
          />
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={500}
            rows={1}
            placeholder="Adicione uma descrição…"
            name="descricao"
            autoComplete="off"
            aria-label="Descrição da playlist"
            className="-mx-1 field-sizing-content min-h-11 w-full resize-none rounded-md bg-transparent px-1 py-2 text-[var(--ds-texto-2)] outline-none placeholder:text-tinta/60 hover:bg-[var(--ds-surface)] focus-visible:bg-[var(--ds-surface)]"
          />
          <p role="status" className="text-xs text-[var(--ds-texto-2)]">Rascunho privado · salvo</p>
          <button
            type="button"
            role="switch"
            aria-checked={noTema}
            aria-label="Entrar no Tema da semana: Chuva de verão"
            onClick={() => setNoTema(!noTema)}
            className="mt-3 flex min-h-11 items-center gap-2 self-start rounded-full border border-[var(--ds-borda)] py-1.5 pl-3 pr-1.5 text-sm"
          >
            <CalendarHeart className="size-4 text-[var(--ds-destaque)]" aria-hidden="true" />
            <span className="font-semibold">Tema da semana</span>
            <span className="max-w-32 truncate text-[var(--ds-texto-2)]">Chuva de verão</span>
            <span aria-hidden="true" className={`ml-1 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-[var(--ds-mov-rapido)] ${noTema ? "bg-[var(--ds-destaque)]" : "bg-tinta/25"}`}>
              <span className={`size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.35)] transition-transform duration-[var(--ds-mov-rapido)] ease-[var(--ds-ease)] ${noTema ? "translate-x-4" : ""}`} />
            </span>
          </button>
        </div>
      </div>

      <section aria-labelledby="titulo-faixas-pl" className="flex flex-col gap-1">
        <h2 id="titulo-faixas-pl" className="flex items-baseline gap-2 text-lg font-bold">
          Faixas <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">{FAIXAS_PLAYLIST.length}</span>
        </h2>
        <ol className="flex flex-col">
          {FAIXAS_PLAYLIST.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-lg py-1.5">
              <CapaArte title={f.titulo} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.titulo}</p>
                <p className="truncate text-sm text-[var(--ds-texto-2)]">{f.artista}</p>
              </div>
              <span className="text-sm tabular-nums text-[var(--ds-texto-2)]">{mmss(f.duracao)}</span>
              <button type="button" aria-label={`Mover ${f.titulo}`} className="flex size-11 items-center justify-center rounded-lg text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]">
                <GripVertical className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* Rodapé leve: linha fina de progresso, texto curto, Adicionar e Publicar. */}
      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 bg-[var(--ds-bg)]/95 backdrop-blur-sm">
        <div
          role="progressbar"
          aria-label="Faixas para publicar"
          aria-valuemin={0}
          aria-valuemax={MIN_PUBLICAR}
          aria-valuenow={FAIXAS_PLAYLIST.length}
          className="h-0.5 bg-[var(--ds-borda)]"
        >
          <div className="h-full bg-[var(--ds-destaque)]" style={{ width: `${(FAIXAS_PLAYLIST.length / MIN_PUBLICAR) * 100}%` }} />
        </div>
        <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 py-3 md:max-w-3xl md:px-8">
          <p className="min-w-0 flex-1 whitespace-nowrap text-sm text-[var(--ds-texto-2)]">
            {faltam > 0 ? <>Faltam <span className="font-semibold tabular-nums text-[var(--ds-texto)]">{faltam}</span><span className="hidden sm:inline"> para publicar</span></> : "Pronta"}
          </p>
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--ds-surface)] px-3 font-semibold hover:bg-[var(--ds-surface-2)]">
            <Plus className="size-5" aria-hidden="true" /> Adicionar
          </button>
          <button type="button" disabled={faltam > 0} className={`${botao} !min-h-11 !px-4`}>Publicar</button>
        </div>
      </div>
    </main>
  );
}

/* ───────────────────────────── Player cheio ───────────────────────────── */

function Player386({ inicial }: { inicial: boolean }) {
  const [tocando, setTocando] = useState(inicial);
  const faixa = { titulo: "Santa Teresa", artista: ARTISTA };
  const arte = <CapaArte title={faixa.titulo} />;
  const acao = (rotulo: string, Icone: typeof Heart): ReactNode => (
    <button key={rotulo} type="button" className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white/80 hover:bg-white/10">
      <Icone className="size-6" aria-hidden="true" />
      {rotulo}
    </button>
  );
  return (
    <section
      aria-label={`Tocando: ${faixa.titulo}`}
      className="tema-escuro fixed inset-0 z-50 overflow-y-auto bg-[var(--ds-bg)] text-white"
      data-testid="player-386"
    >
      <div
        className="flex min-h-full flex-col items-center gap-7 px-6 pb-8 pt-4"
        style={{ background: "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, #3a6ea5 26%, transparent), transparent 70%)" }}
      >
        <div className="flex w-full max-w-md items-center justify-between">
          <Link href="/prototipo/386" aria-label="Fechar player" className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
            <ChevronDown className="size-7" aria-hidden="true" />
          </Link>
          <span className="text-sm font-semibold text-white/70">No ar</span>
          <button type="button" aria-label="EQ: abrir o equalizador" className="flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-bold tracking-wide text-white/90 hover:bg-white/10">
            <SlidersVertical className="size-5" aria-hidden="true" /> EQ
          </button>
        </div>

        <CapaVinil capa={arte} rotulo={<CapaArte title={faixa.titulo} />} tocando={tocando} className="w-[min(86vw,24rem)] md:mt-4" />

        <div className="flex w-[min(86vw,24rem)] flex-col gap-1">
          <h2 className="text-balance text-2xl font-bold">{faixa.titulo}</h2>
          <p className="text-white/70">{faixa.artista}</p>
        </div>

        <div className="flex w-[min(86vw,24rem)] flex-col gap-1">
          <OndaArquivo alturas={alturasDaOnda("santa-teresa", 56)} progresso={0.38} className="h-12" />
          <div className="flex justify-between text-sm text-white/70 tabular-nums">
            <span>1:24</span>
            <span>3:42</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <button type="button" aria-label="Faixa anterior" className="flex size-14 items-center justify-center rounded-full hover:bg-white/10">
            <SkipBack className="size-7 fill-white" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setTocando(!tocando)}
            aria-label={tocando ? "Pausar" : "Tocar"}
            className="foco-claro flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-night-900 shadow-[0_8px_16px_-6px_rgba(232,154,60,0.6)]"
          >
            {tocando ? <Pause className="size-9 fill-night-900" aria-hidden="true" /> : <Play className="ml-1 size-9 fill-night-900" aria-hidden="true" />}
          </button>
          <button type="button" aria-label="Próxima faixa" className="flex size-14 items-center justify-center rounded-full hover:bg-white/10">
            <SkipForward className="size-7 fill-white" aria-hidden="true" />
          </button>
        </div>

        <div className="flex w-full max-w-md justify-around">
          {acao("Curtir", Heart)}
          {acao("Salvar", Bookmark)}
          {acao("Apoiar", HeartHandshake)}
          {acao("Fila", ListMusic)}
          {acao("Compartilhar", Share2)}
        </div>
      </div>
    </section>
  );
}
