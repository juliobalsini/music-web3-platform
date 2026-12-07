"use client";

import { Check, EyeOff, GripVertical, MoreHorizontal, Pause, Play, Plus, Search, Star, Trash2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";

import { adicionarFaixaA, curarFaixa, marcarTema, publicar, removerFaixaDe, reordenarFaixas, salvarDetalhes } from "@/app/playlist/actions";
import { Capa } from "@/components/capa";
import { CapaEditor } from "@/components/capa-editor";
import { CapaPlaylist } from "@/components/capa-playlist";
import { BannerTema } from "@/components/tema-semana";
import { Interruptor, PainelInferior } from "@/components/ds/interativos";
import { usePlayer, useTempo } from "@/components/player-provider";
import { campo, botao } from "@/components/ui";
import type { TemaAtual } from "@/lib/playlists/tema";
import { MIN_FAIXAS_PUBLICAR, NOTA_MAX, reordenar, type Curadoria } from "@/lib/playlists/rules";
import {
  destinoArraste,
  deveRemoverAoDeslizar,
  faixasDaAba,
  generoPredominante,
  inicioDaPrevia,
  PREVIA_SEGUNDOS,
  progressoPublicar,
  textoContador,
  type AbaGaveta,
} from "@/lib/playlists/sugestoes";
import { EVENTO, lerLocal } from "@/lib/radio/continuar-local";
import { climaAgora } from "@/lib/radio/home";
import { buscar, formatDuracao, type FaixaListada } from "@/lib/radio/rules";

export type FaixaEditor = FaixaListada;

/** Tipo de dado do arraste do painel para a lista (desktop). */
const TIPO_ARRASTE = "application/x-radioon-faixa";
/** Tempo do "Desfazer" depois de remover uma faixa. */
const DESFAZER_MS = 6000;
const ABAS: readonly { id: AbaGaveta; rotulo: string }[] = [
  { id: "sugestoes", rotulo: "Sugestões" },
  { id: "curtidas", rotulo: "Curtidas" },
  { id: "recentes", rotulo: "Recentes" },
  { id: "tema", rotulo: "Tema da semana" },
];
const VAZIO_DA_ABA: Record<AbaGaveta, string> = {
  sugestoes: "Todas as faixas do catálogo já estão na playlist.",
  curtidas: "As faixas que você curtir aparecem aqui.",
  recentes: "O que você ouviu por último aparece aqui.",
  tema: "Nenhuma playlist entrou no tema desta semana ainda.",
};

/** Ids das faixas ouvidas recentemente neste aparelho (histórico do "Continue ouvindo"). */
function useRecentes(): string {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENTO, cb);
      return () => window.removeEventListener(EVENTO, cb);
    },
    () => lerLocal().filter((a) => a.tipo === "faixa").map((a) => a.id).join(","),
    () => "",
  );
}

/** Para a prévia ao chegar a 15 s (componente à parte: só ele re-renderiza a cada atualização do tempo). */
function FimDaPrevia({ previa, aoFim }: { previa: { id: string; ate: number } | null; aoFim: () => void }) {
  const { atual } = useTempo();
  const { atual: faixa, estado } = usePlayer();
  useEffect(() => {
    if (!previa) return;
    if (faixa?.id !== previa.id) return aoFim();
    if (estado === "tocando" && atual >= previa.ate) aoFim();
  }, [previa, faixa, estado, atual, aoFim]);
  return null;
}

const ehCelular = () => typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches;

/**
 * Editor de playlist v2 (#337): uma coluna no celular (capa, título, descrição e a lista com linhas completas) e a
 * gaveta "Adicionar músicas" com abas e seleção múltipla; no desktop a gaveta vira painel fixo à direita.
 * Salvamento automático; a barra do rodapé mostra quanto falta para publicar.
 */
export function EditorPlaylist({
  id,
  titulo: tituloInicial,
  descricao: descricaoInicial,
  faixas: faixasIniciais,
  catalogo,
  publicada,
  capa: capaInicial = null,
  curadoria: curadoriaInicial = {},
  tema = null,
  marcadaNoTema = false,
  faixasDoTema = [],
}: {
  id: string;
  titulo: string;
  descricao: string;
  faixas: FaixaEditor[];
  catalogo: FaixaEditor[];
  publicada: boolean;
  capa?: string | null;
  curadoria?: Record<string, Curadoria>;
  /** Tema desta semana (null = não mostra o banner). */
  tema?: TemaAtual | null;
  marcadaNoTema?: boolean;
  /** Ids das faixas das playlists marcadas no tema desta semana (aba "Tema da semana"). */
  faixasDoTema?: string[];
}) {
  const router = useRouter();
  const player = usePlayer();
  const [titulo, setTitulo] = useState(tituloInicial);
  const [capa, setCapa] = useState(capaInicial);
  const [descricao, setDescricao] = useState(descricaoInicial);
  const [faixas, setFaixas] = useState(faixasIniciais);
  const [estado, setEstado] = useState<"salvo" | "salvando" | "erro">("salvo");
  const [aviso, setAviso] = useState<string | null>(null);
  // Rascunho vazio no celular: a gaveta já abre (no desktop o painel está sempre à vista).
  const [painel, setPainel] = useState(() => faixasIniciais.length === 0 && ehCelular());
  const [sobre, setSobre] = useState(false);
  const [consulta, setConsulta] = useState("");
  const [aba, setAba] = useState<AbaGaveta>("sugestoes");
  // Faixas que já estavam na playlist ao abrir a gaveta (somem dela); as adicionadas depois ficam com ✓.
  const [fixas, setFixas] = useState<Set<string>>(() => new Set(faixasIniciais.map((f) => f.id)));
  const [sessao, setSessao] = useState<Set<string>>(() => new Set());
  const [novas, setNovas] = useState<Set<string>>(() => new Set());
  const [previa, setPrevia] = useState<{ id: string; ate: number } | null>(null);
  const [desfazer, setDesfazer] = useState<{ faixa: FaixaEditor; indice: number; cura: Curadoria } | null>(null);
  const [pendente, iniciar] = useTransition();
  const primeira = useRef(true);
  const recentes = useRecentes();
  const [agora] = useState(() => Date.now());
  const [curadoria, setCuradoria] = useState(curadoriaInicial);
  const [curando, setCurando] = useState<FaixaEditor | null>(null);
  const [nota, setNota] = useState("");
  const [salvandoNota, setSalvandoNota] = useState(false);
  const [noTema, setNoTema] = useState(marcadaNoTema);
  const [marcandoTema, setMarcandoTema] = useState(false);

  // Salvamento automático (rascunho): espera 800 ms sem digitar.
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (titulo.trim() === "") return;
    const t = setTimeout(async () => {
      const r = await salvarDetalhes(id, titulo, descricao);
      setEstado(r.ok ? "salvo" : "erro");
    }, 800);
    return () => clearTimeout(t);
  }, [id, titulo, descricao]);

  useEffect(() => {
    if (!desfazer) return;
    const t = setTimeout(() => setDesfazer(null), DESFAZER_MS);
    return () => clearTimeout(t);
  }, [desfazer]);

  const naPlaylist = new Set(faixas.map((f) => f.id));
  const busca = consulta.trim();
  const lista = busca
    ? buscar(catalogo.filter((f) => !fixas.has(f.id)), busca, (f) => [f.title, f.artistName]).slice(0, 40)
    : faixasDaAba(aba, catalogo, {
        fixas,
        clima: climaAgora(agora),
        genero: generoPredominante(faixas),
        recentes: recentes ? recentes.split(",") : [],
        curtidas: player.reacoes.like,
        tema: faixasDoTema,
      });
  const progresso = progressoPublicar(faixas.length, MIN_FAIXAS_PUBLICAR);

  async function adicionar(f: FaixaEditor) {
    if (naPlaylist.has(f.id)) return;
    setFaixas((l) => (l.some((x) => x.id === f.id) ? l : [...l, f]));
    setNovas((s) => new Set(s).add(f.id));
    const r = await adicionarFaixaA(id, f.id);
    if (!r.ok) {
      setFaixas((l) => l.filter((x) => x.id !== f.id));
      setAviso(r.erro);
    }
    return r.ok;
  }
  async function remover(f: FaixaEditor, comDesfazer = true) {
    const antes = faixas;
    const indice = antes.findIndex((x) => x.id === f.id);
    if (indice < 0) return;
    setFaixas((l) => l.filter((x) => x.id !== f.id));
    if (comDesfazer) setDesfazer({ faixa: f, indice, cura: curaDe(f.id) });
    const r = await removerFaixaDe(id, f.id);
    if (!r.ok) {
      setFaixas(antes);
      setDesfazer(null);
      setAviso(r.erro);
    }
  }
  async function desfazerRemocao() {
    const d = desfazer;
    if (!d) return;
    setDesfazer(null);
    const antes = faixas;
    const nova = [...faixas];
    nova.splice(Math.min(d.indice, nova.length), 0, d.faixa);
    setFaixas(nova);
    const r = await adicionarFaixaA(id, d.faixa.id);
    if (!r.ok) {
      setFaixas(antes);
      setAviso(r.erro);
      return;
    }
    // Volta à posição de antes e recupera nota, destaque e ocultar.
    if (d.indice < nova.length - 1) await reordenarFaixas(id, nova.map((f) => f.id));
    if (d.cura.note || d.cura.featured || d.cura.hidden) await curarFaixa(id, d.faixa.id, d.cura);
  }
  /** Toque no + da gaveta: adiciona (vibração curta); tocar de novo no ✓ tira. */
  async function alternarNaGaveta(f: FaixaEditor) {
    setAviso(null);
    if (naPlaylist.has(f.id)) {
      setSessao((s) => {
        const n = new Set(s);
        n.delete(f.id);
        return n;
      });
      return remover(f, false);
    }
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(12);
    setSessao((s) => new Set(s).add(f.id));
    if (!(await adicionar(f)))
      setSessao((s) => {
        const n = new Set(s);
        n.delete(f.id);
        return n;
      });
  }
  async function salvarOrdem(antes: FaixaEditor[], nova: FaixaEditor[]) {
    if (antes.map((f) => f.id).join() === nova.map((f) => f.id).join()) return;
    const r = await reordenarFaixas(id, nova.map((f) => f.id));
    if (!r.ok) {
      setFaixas(antes);
      setAviso(r.erro);
    }
  }
  function mover(de: number, para: number) {
    const antes = faixas;
    const nova = reordenar(faixas, de, para);
    setFaixas(nova);
    void salvarOrdem(antes, nova);
  }
  const curaDe = (trackId: string): Curadoria => curadoria[trackId] ?? { note: null, featured: false, hidden: false };
  function abrirCuradoria(f: FaixaEditor) {
    setCurando(f);
    setNota(curaDe(f.id).note ?? "");
  }
  /** Aplica na hora (otimista) e desfaz se o servidor recusar. */
  async function curar(trackId: string, mudanca: Partial<Curadoria>) {
    const antes = curaDe(trackId);
    setCuradoria((c) => ({ ...c, [trackId]: { ...antes, ...mudanca } }));
    const r = await curarFaixa(id, trackId, mudanca);
    if (!r.ok) {
      setCuradoria((c) => ({ ...c, [trackId]: antes }));
      setAviso(r.erro);
    }
    return r.ok;
  }
  async function salvarNota() {
    if (!curando) return;
    setSalvandoNota(true);
    const ok = await curar(curando.id, { note: nota.trim() === "" ? null : nota.trim() });
    setSalvandoNota(false);
    if (ok) setCurando(null);
  }

  function alternarPrevia(f: FaixaEditor) {
    if (previa?.id === f.id) {
      if (player.estado === "tocando") player.alternar();
      setPrevia(null);
      return;
    }
    const inicio = inicioDaPrevia(f.durationSec);
    setPrevia({ id: f.id, ate: inicio + PREVIA_SEGUNDOS });
    player.tocar(f, [f], false, inicio);
  }
  function fimDaPrevia() {
    if (previa && player.atual?.id === previa.id && player.estado === "tocando") player.alternar();
    setPrevia(null);
  }
  function abrirPainel() {
    setFixas(new Set(faixas.map((f) => f.id)));
    setSessao(new Set());
    setPainel(true);
  }
  function fecharPainel() {
    setPainel(false);
    if (previa) fimDaPrevia();
  }
  async function alternarTema(v: boolean) {
    setAviso(null);
    setNoTema(v);
    setMarcandoTema(true);
    const r = await marcarTema(id, v);
    setMarcandoTema(false);
    if (!r.ok) {
      setNoTema(!v);
      setAviso(r.erro);
    }
  }
  function aoPublicar() {
    setAviso(null);
    iniciar(async () => {
      const r = await publicar(id);
      if (!r.ok) return setAviso(r.erro);
      router.replace(`/playlist/${id}?publicada=1`);
      router.refresh();
    });
  }

  const gaveta = (desktop: boolean) => (
    <GavetaAdicionar
      consulta={consulta}
      aoBuscar={setConsulta}
      aba={aba}
      aoMudarAba={setAba}
      faixas={lista}
      vazio={busca ? "Nenhuma faixa encontrada." : VAZIO_DA_ABA[aba]}
      apoioAba={!busca && aba === "tema" && tema ? tema.titulo : null}
      naPlaylist={naPlaylist}
      previa={previa?.id ?? null}
      aoPrevia={alternarPrevia}
      aoAlternar={(f) => void alternarNaGaveta(f)}
      arrastavel={desktop}
    />
  );

  // A barra do rodapé fica acima da navegação (e do mini player, quando há algo tocando).
  const alturaRodape = player.atual ? "bottom-[calc(9.75rem+env(safe-area-inset-bottom))]" : "bottom-[calc(4.5rem+env(safe-area-inset-bottom))]";

  return (
    <div className="flex flex-col gap-4 lg:grid lg:w-[min(64rem,calc(100vw-3rem))] lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-10 lg:self-center" data-testid="editor-playlist">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col items-center gap-3">
          <CapaEditor id={id} capa={capa} titulo={titulo || tituloInicial} aoMudar={setCapa}>
            <CapaPlaylist titulo={titulo || tituloInicial} faixas={faixas} capa={capa} className="aspect-square w-[min(84vw,22rem)]" />
          </CapaEditor>
          <div className="flex w-full min-w-0 flex-col gap-1">
            <input
              value={titulo}
              onChange={(e) => { setEstado("salvando"); setTitulo(e.target.value); }}
              maxLength={200}
              aria-label="Título da playlist"
              className="w-full rounded-lg bg-transparent px-1 text-2xl font-semibold text-balance outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
            <p role="status" data-testid="estado-salvo" className="px-1 text-xs text-[var(--ds-texto-2)]">
              {publicada ? "Publicada · " : "Rascunho privado · "}
              {estado === "salvando" ? "salvando…" : estado === "erro" ? "não foi possível salvar" : "salvo"}
            </p>
          </div>
        </div>
        <textarea
          value={descricao}
          onChange={(e) => { setEstado("salvando"); setDescricao(e.target.value); }}
          maxLength={500}
          rows={2}
          name="descricao"
          placeholder="Descrição (opcional)…"
          aria-label="Descrição da playlist"
          className={`${campo} resize-none`}
        />

        {aviso && <p role="alert" className="rounded-lg bg-tinta/10 px-3 py-2 text-sm">{aviso}</p>}

        <section
          aria-labelledby="titulo-faixas"
          className={`flex flex-col gap-2 rounded-xl transition-shadow ${sobre ? "ring-2 ring-brand" : ""}`}
          onDragOver={(e) => { if (e.dataTransfer.types.includes(TIPO_ARRASTE)) { e.preventDefault(); setSobre(true); } }}
          onDragLeave={() => setSobre(false)}
          onDrop={(e) => {
            setSobre(false);
            const fid = e.dataTransfer.getData(TIPO_ARRASTE);
            const f = catalogo.find((x) => x.id === fid);
            if (f) { e.preventDefault(); void adicionar(f); }
          }}
          data-testid="zona-lista"
        >
          <h2 id="titulo-faixas" className="flex items-baseline gap-2 text-lg font-bold">
            Faixas da playlist <span className="text-sm font-normal tabular-nums text-[var(--ds-texto-2)]">{faixas.length}</span>
          </h2>
          {faixas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--ds-borda)] px-4 py-8 text-center text-[var(--ds-texto-2)] text-pretty">
              <span className="lg:hidden">Toque em Adicionar músicas para começar.</span>
              <span className="hidden lg:inline">Arraste músicas do painel para cá.</span>
            </p>
          ) : (
            <ListaEditavel faixas={faixas} novas={novas} setFaixas={setFaixas} mover={mover} salvarOrdem={salvarOrdem} remover={(f) => void remover(f)} curaDe={curaDe} abrirCuradoria={abrirCuradoria} />
          )}
        </section>

        {tema && (
          <BannerTema tema={tema}>
            <div className="-mx-4 -mb-4 border-t border-tinta/10">
              <Interruptor
                titulo="Tema da semana"
                apoio={publicada ? "Sua playlist aparece no tema, no hub de playlists." : "Ao publicar, ela aparece no tema, no hub de playlists."}
                ligado={noTema}
                desabilitado={marcandoTema}
                aoMudar={(v) => void alternarTema(v)}
                testId="marcar-tema"
              />
            </div>
          </BannerTema>
        )}

        {/* Rodapé fixo: desfazer, progresso para publicar, Adicionar músicas e Publicar. */}
        <div
          className={`sticky ${alturaRodape} z-20 flex flex-col gap-3 lg:static rounded-2xl bg-[var(--ds-bg-2)] p-3 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.55)] ring-1 ring-[var(--ds-borda)] ${publicada && !desfazer ? "lg:hidden" : ""}`}
          data-testid="rodape-editor"
        >
          {desfazer && (
            <div role="status" className="flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate">“{desfazer.faixa.title}” removida</span>
              <button type="button" onClick={() => void desfazerRemocao()} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-semibold text-brand hover:bg-tinta/10" data-testid="desfazer">
                <Undo2 className="size-4" aria-hidden="true" /> Desfazer
              </button>
            </div>
          )}
          {!publicada && (
            <div className="flex flex-col gap-1.5">
              <p className="flex justify-between text-sm" data-testid="progresso-publicar">
                <span className="font-semibold">{progresso.pronta ? "Pronta para publicar" : `${progresso.faltam === 1 ? "Falta 1 faixa" : `Faltam ${progresso.faltam} faixas`} para publicar`}</span>
                <span className="tabular-nums text-[var(--ds-texto-2)]">{Math.min(faixas.length, MIN_FAIXAS_PUBLICAR)}/{MIN_FAIXAS_PUBLICAR}</span>
              </p>
              <div
                role="progressbar"
                aria-label="Faixas para publicar"
                aria-valuemin={0}
                aria-valuemax={MIN_FAIXAS_PUBLICAR}
                aria-valuenow={Math.min(faixas.length, MIN_FAIXAS_PUBLICAR)}
                className="h-1.5 overflow-hidden rounded-full bg-[var(--ds-surface-2)]"
              >
                <div className="ds-barra h-full rounded-full bg-[var(--ds-destaque)]" style={{ width: `${progresso.fracao * 100}%` }} />
              </div>
            </div>
          )}
          <div className={`flex gap-2 ${!publicada && progresso.pronta ? "" : "lg:hidden"}`}>
            <button
              type="button"
              onClick={abrirPainel}
              className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg px-4 font-semibold lg:hidden ${progresso.pronta && !publicada ? "bg-[var(--ds-surface)] text-tinta" : `${botao}`}`}
              data-testid="adicionar-faixas"
            >
              <Plus className="size-5" aria-hidden="true" /> Adicionar músicas
            </button>
            {!publicada && progresso.pronta && (
              <button type="button" disabled={pendente} onClick={aoPublicar} className={`${botao} ds-entrar flex-1`} data-testid="publicar">
                {pendente ? "Publicando…" : "Publicar"}
              </button>
            )}
          </div>
        </div>
      </div>

      <aside aria-label="Adicionar músicas" className="sticky top-20 hidden max-h-[calc(100dvh-7rem)] flex-col gap-3 rounded-2xl bg-[var(--ds-surface)] p-4 lg:flex" data-testid="sugestoes-desktop">
        <h2 className="text-lg font-bold">Adicionar músicas</h2>
        {gaveta(true)}
      </aside>

      <FimDaPrevia previa={previa} aoFim={fimDaPrevia} />

      <PainelInferior aberto={!!curando} aoFechar={() => setCurando(null)} titulo={curando ? curando.title : "Curadoria"}>
        {curando && (
          <div className="flex flex-col gap-4" data-testid="painel-curadoria">
            <div className="divide-y divide-tinta/10 rounded-xl bg-tinta/5">
              <Interruptor
                titulo="Destacar"
                apoio="Aparece em Em destaque, no topo da playlist."
                ligado={curaDe(curando.id).featured}
                aoMudar={(v) => void curar(curando.id, { featured: v })}
                testId="curadoria-destacar"
              />
              <Interruptor
                titulo="Ocultar"
                apoio="Só você continua vendo esta faixa aqui."
                ligado={curaDe(curando.id).hidden}
                aoMudar={(v) => void curar(curando.id, { hidden: v })}
                testId="curadoria-ocultar"
              />
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold">Sua nota</span>
              <textarea
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                maxLength={NOTA_MAX}
                rows={3}
                placeholder="Por que esta faixa está aqui?"
                className={`${campo} resize-none`}
                data-testid="curadoria-nota"
              />
              <span className="self-end text-xs tabular-nums text-[var(--ds-texto-2)]">{nota.length}/{NOTA_MAX}</span>
            </label>
            <button type="button" onClick={salvarNota} disabled={salvandoNota || nota.trim() === (curaDe(curando.id).note ?? "")} className={`${botao} disabled:opacity-50`} data-testid="curadoria-salvar-nota">
              {salvandoNota ? "Salvando…" : "Salvar nota"}
            </button>
            <button
              type="button"
              onClick={() => { const f = curando; setCurando(null); void remover(f); }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg font-semibold text-[var(--ds-erro)] hover:bg-tinta/10"
              data-testid="curadoria-remover"
            >
              <Trash2 className="size-4" aria-hidden="true" /> Remover da playlist
            </button>
          </div>
        )}
      </PainelInferior>

      <PainelInferior aberto={painel} aoFechar={fecharPainel} titulo="Adicionar músicas">
        <div className="flex flex-col gap-3" data-testid="painel-adicionar">
          {gaveta(false)}
          <div className="flex items-center gap-3 border-t border-[var(--ds-borda)] pt-3">
            <p role="status" className="min-w-0 flex-1 text-sm tabular-nums text-[var(--ds-texto-2)]" data-testid="contador-gaveta">
              {textoContador(sessao.size, faixas.length, MIN_FAIXAS_PUBLICAR, publicada)}
            </p>
            <button type="button" onClick={fecharPainel} className={botao} data-testid="concluir-gaveta">
              Concluir
            </button>
          </div>
        </div>
      </PainelInferior>
    </div>
  );
}

/** Conteúdo da gaveta / painel "Adicionar músicas": busca, abas em chips e linhas com prévia e +/✓. */
function GavetaAdicionar({
  consulta,
  aoBuscar,
  aba,
  aoMudarAba,
  faixas,
  vazio,
  apoioAba,
  naPlaylist,
  previa,
  aoPrevia,
  aoAlternar,
  arrastavel,
}: {
  consulta: string;
  aoBuscar: (v: string) => void;
  aba: AbaGaveta;
  aoMudarAba: (a: AbaGaveta) => void;
  faixas: FaixaEditor[];
  vazio: string;
  apoioAba: string | null;
  naPlaylist: Set<string>;
  previa: string | null;
  aoPrevia: (f: FaixaEditor) => void;
  aoAlternar: (f: FaixaEditor) => void;
  arrastavel: boolean;
}) {
  const buscando = consulta.trim() !== "";
  const mover = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const prox = ABAS[(i + d + ABAS.length) % ABAS.length].id;
    aoMudarAba(prox);
    (e.currentTarget.parentElement?.querySelector(`[data-aba="${prox}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ds-texto-2)]" aria-hidden="true" />
        <input type="search" name="busca-faixas" autoComplete="off" value={consulta} onChange={(e) => aoBuscar(e.target.value)} placeholder="Buscar faixa ou artista…" aria-label="Buscar faixa ou artista" className={`${campo} pl-9`} />
      </div>
      {!buscando && (
        <div role="radiogroup" aria-label="Origem das músicas" className="trilho -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5">
          {ABAS.map((a, i) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              data-aba={a.id}
              aria-checked={aba === a.id}
              tabIndex={aba === a.id ? 0 : -1}
              onClick={() => aoMudarAba(a.id)}
              onKeyDown={(e) => mover(e, i)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-[var(--ds-mov-rapido)] ${
                aba === a.id ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface)] text-[var(--ds-texto-2)] hover:text-[var(--ds-texto)]"
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>
      )}
      {apoioAba && <p className="text-sm text-[var(--ds-texto-2)]">Tema: <span className="font-semibold text-[var(--ds-texto)]">{apoioAba}</span></p>}
      <div className={`flex flex-col overflow-y-auto overscroll-contain ${arrastavel ? "min-h-0 flex-1" : "max-h-[48dvh]"}`}>
        {faixas.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--ds-texto-2)] text-pretty">{vazio}</p>
        ) : (
          <ul aria-label={buscando ? "Resultados da busca" : ABAS.find((a) => a.id === aba)?.rotulo} className="flex flex-col">
            {faixas.map((f) => {
              const tocando = previa === f.id;
              const dentro = naPlaylist.has(f.id);
              return (
                <li
                  key={f.id}
                  draggable={arrastavel && !dentro}
                  onDragStart={arrastavel ? (e) => { e.dataTransfer.setData(TIPO_ARRASTE, f.id); e.dataTransfer.effectAllowed = "copy"; } : undefined}
                  className={`flex min-h-14 items-center gap-3 py-1 ${arrastavel && !dentro ? "cursor-grab" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => aoPrevia(f)}
                    aria-label={tocando ? `Parar prévia de ${f.title}` : `Ouvir prévia de 15 s de ${f.title}`}
                    aria-pressed={tocando}
                    className="relative shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Capa id={f.id} title={f.title} hasCover={f.hasCover} className="size-11" />
                    <span className={`absolute inset-0 grid place-items-center rounded-md bg-black/45 text-white ${tocando ? "" : "opacity-90"}`}>
                      {tocando ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                    </span>
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{f.title}</span>
                    <span className="block truncate text-sm text-[var(--ds-texto-2)]">{f.artistName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => aoAlternar(f)}
                    aria-label={`Adicionar ${f.title}`}
                    aria-pressed={dentro}
                    className={`grid size-11 shrink-0 place-items-center rounded-full transition-[transform,background-color] duration-[var(--ds-mov-rapido)] active:scale-90 ${
                      dentro ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "text-tinta ring-1 ring-inset ring-[var(--ds-borda)] hover:bg-[var(--ds-surface)]"
                    }`}
                  >
                    {dentro ? <Check className="size-5" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

/**
 * Lista do editor: linhas completas (nº, capa, título, artista e duração). Arrastar pela alça reordena (setas ↑/↓
 * na alça fazem o mesmo pelo teclado); deslizar a linha para a esquerda remove (com Desfazer); ⋯ abre nota,
 * destaque, ocultar e remover.
 */
function ListaEditavel({
  faixas,
  novas,
  setFaixas,
  mover,
  salvarOrdem,
  remover,
  curaDe,
  abrirCuradoria,
}: {
  faixas: FaixaEditor[];
  novas: Set<string>;
  setFaixas: (f: FaixaEditor[]) => void;
  mover: (de: number, para: number) => void;
  salvarOrdem: (antes: FaixaEditor[], nova: FaixaEditor[]) => Promise<void>;
  remover: (f: FaixaEditor) => void;
  curaDe: (trackId: string) => Curadoria;
  abrirCuradoria: (f: FaixaEditor) => void;
}) {
  const arraste = useRef<{ id: string; y0: number; altura: number; inicial: FaixaEditor[]; atual: FaixaEditor[] } | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const deslize = useRef<{ id: string; x0: number; y0: number; horizontal: boolean | null } | null>(null);
  const [dx, setDx] = useState<{ id: string; v: number } | null>(null);

  function iniciarArraste(e: React.PointerEvent<HTMLButtonElement>, f: FaixaEditor) {
    const li = e.currentTarget.closest("li");
    e.currentTarget.setPointerCapture(e.pointerId);
    arraste.current = { id: f.id, y0: e.clientY, altura: li?.offsetHeight || 64, inicial: faixas, atual: faixas };
    setArrastando(f.id);
  }
  function moverArraste(e: React.PointerEvent<HTMLButtonElement>) {
    const a = arraste.current;
    if (!a) return;
    const de = a.atual.findIndex((x) => x.id === a.id);
    const para = destinoArraste(de, e.clientY - a.y0, a.altura, a.atual.length);
    if (para === de) return;
    const nova = reordenar(a.atual, de, para);
    a.atual = nova;
    a.y0 += (para - de) * a.altura;
    setFaixas(nova);
  }
  function soltarArraste() {
    const a = arraste.current;
    arraste.current = null;
    setArrastando(null);
    if (a) void salvarOrdem(a.inicial, a.atual);
  }

  function iniciarDeslize(e: React.PointerEvent<HTMLLIElement>, f: FaixaEditor) {
    if ((e.target as HTMLElement).closest("button")) return;
    deslize.current = { id: f.id, x0: e.clientX, y0: e.clientY, horizontal: null };
  }
  function moverDeslize(e: React.PointerEvent<HTMLLIElement>) {
    const d = deslize.current;
    if (!d) return;
    const vx = e.clientX - d.x0;
    const vy = e.clientY - d.y0;
    if (d.horizontal === null && Math.abs(vx) + Math.abs(vy) > 8) {
      d.horizontal = Math.abs(vx) > Math.abs(vy);
      if (d.horizontal) e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.horizontal) setDx({ id: d.id, v: Math.min(0, vx) });
  }
  function soltarDeslize(f: FaixaEditor) {
    const d = deslize.current;
    deslize.current = null;
    const v = dx?.id === f.id ? dx.v : 0;
    setDx(null);
    if (d?.horizontal && deveRemoverAoDeslizar(v)) remover(f);
  }

  return (
    <ol aria-label="Faixas da playlist" className="-mx-2 flex flex-col">
      {faixas.map((f, i) => {
        const desloc = dx?.id === f.id ? dx.v : 0;
        const c = curaDe(f.id);
        const vaiRemover = deveRemoverAoDeslizar(desloc);
        return (
          <li
            key={f.id}
            onPointerDown={(e) => iniciarDeslize(e, f)}
            onPointerMove={moverDeslize}
            onPointerUp={() => soltarDeslize(f)}
            onPointerCancel={() => { deslize.current = null; setDx(null); }}
            style={{ touchAction: "pan-y" }}
            className={`relative scroll-mb-56 overflow-hidden rounded-lg ${arrastando || desloc ? "select-none" : ""} ${novas.has(f.id) ? "ds-entrar" : ""}`}
            data-testid="faixa-editor"
          >
            {desloc < 0 && (
              <span aria-hidden="true" className={`absolute inset-0 flex items-center justify-end gap-2 pr-4 text-sm font-semibold transition-colors ${vaiRemover ? "bg-[var(--ds-erro)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface-2)] text-[var(--ds-texto-2)]"}`}>
                <Trash2 className="size-4" /> Remover
              </span>
            )}
            <div
              style={{ transform: desloc ? `translateX(${desloc}px)` : undefined }}
              className={`relative flex min-h-16 items-center gap-2 py-2 pl-1 ${desloc ? "bg-[var(--ds-bg)]" : "transition-transform duration-[var(--ds-mov)] ease-[var(--ds-ease)]"} ${arrastando === f.id ? "z-10 rounded-lg bg-[var(--ds-bg-2)] shadow-lg ring-1 ring-[var(--ds-borda)]" : ""}`}
            >
              <span className="w-5 shrink-0 text-center text-sm tabular-nums text-[var(--ds-texto-2)]">{i + 1}</span>
              <Capa id={f.id} title={f.title} hasCover={f.hasCover} className={`size-11 shrink-0 ${c.hidden ? "opacity-40" : ""}`} />
              <span className={`min-w-0 flex-1 ${c.hidden ? "opacity-60" : ""}`}>
                <span className="flex items-center gap-1.5">
                  {c.featured && <Star className="size-3.5 shrink-0 fill-brand text-brand" aria-label="Em destaque" />}
                  {c.hidden && <EyeOff className="size-3.5 shrink-0 text-[var(--ds-texto-2)]" aria-label="Oculta para o público" />}
                  <span className="truncate font-medium" data-testid="titulo-faixa-editor">{f.title}</span>
                </span>
                <span className="flex gap-1.5 text-sm text-[var(--ds-texto-2)]">
                  <span className="min-w-0 truncate">{c.note ? <span className="italic">“{c.note}”</span> : f.artistName}</span>
                  {f.durationSec ? <span className="shrink-0 tabular-nums">· {formatDuracao(f.durationSec)}</span> : null}
                </span>
              </span>
              <button type="button" onClick={() => abrirCuradoria(f)} aria-label={`Opções de ${f.title}: nota, destacar, ocultar, remover`} className="grid size-11 shrink-0 place-items-center rounded-lg text-[var(--ds-texto-2)] hover:bg-tinta/10" data-testid="abrir-curadoria">
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => iniciarArraste(e, f)}
                onPointerMove={moverArraste}
                onPointerUp={soltarArraste}
                onPointerCancel={soltarArraste}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); mover(i, i - 1); }
                  if (e.key === "ArrowDown" && i < faixas.length - 1) { e.preventDefault(); mover(i, i + 1); }
                }}
                aria-label={`Mover ${f.title} (posição ${i + 1} de ${faixas.length}; setas para cima e para baixo)`}
                className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-[var(--ds-texto-2)] hover:bg-tinta/10 active:cursor-grabbing"
              >
                <GripVertical className="size-5" aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
