"use client";

import { BookmarkSimpleIcon as Bookmark, CaretDownIcon as ChevronDown, HeartIcon as Heart, HandHeartIcon as HeartHandshake, PauseIcon as Pause, PlayIcon as Play, ShareNetworkIcon as Share2, SkipBackIcon as SkipBack, SkipForwardIcon as SkipForward, PlaylistIcon as ListMusic, SlidersIcon as SlidersVertical } from "@phosphor-icons/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { PainelCompartilharAlvo } from "@/components/story-paineis";
import { PainelFila } from "@/components/painel-fila";
import { Capa } from "@/components/capa";
import { CapaLuz } from "@/components/capa-luz";
import { CapaVinil } from "@/components/capa-vinil";
import { BotaoEntrar, useLoginContextual } from "@/components/login-contextual";
import { Onda } from "@/components/onda";
import { abrirEq } from "@/lib/player/painel-eq";
import { usePlayer, useTempo, type TipoReacao } from "@/components/player-provider";
import { cartaoDaFaixa } from "@/lib/compartilhar/cartao";

const MOTIVO_REACAO: Record<TipoReacao, string> = {
  like: "Entre para curtir e guardar suas favoritas.",
  save: "Entre para salvar faixas na sua Biblioteca.",
  support: "Entre para apoiar artistas.",
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Player em tela cheia: <dialog> modal (foco preso, Esc fecha); vinil central com a capa como selo, girando só enquanto toca. */
/** Checkpoint do #441: a rota /prototipo/player (só fora de produção) marca `data-prototipo="luz"` no <html>. */
function assinarPrototipo(aviso: () => void) {
  const o = new MutationObserver(aviso);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-prototipo"] });
  return () => o.disconnect();
}
const prototipoLuz = () => document.documentElement.dataset.prototipo === "luz";

export function PlayerCheio() {
  const luz = useSyncExternalStore(assinarPrototipo, prototipoLuz, () => false);
  const { atual, estado, aberto, abrir, alternar, proxima, anterior, reacoes, reagir } = usePlayer();
  const { atual: t, duracao } = useTempo();
  const ref = useRef<HTMLDialogElement>(null);
  const [filaAberta, setFilaAberta] = useState(false);
  const [compartilhando, setCompartilhando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; login?: boolean } | null>(null);
  const { pedirLogin } = useLoginContextual();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  if (!atual) return <dialog ref={ref} aria-label="Player" onClose={() => abrir(false)} />;
  const tocando = estado === "tocando";
  const ficha = [
    ["Compositor", atual.composer],
    ["Intérpretes", atual.performers],
    ["Álbum", atual.album],
    ["Selo", atual.label],
  ].filter((x): x is [string, string] => !!x[1]);

  async function reacao(tipo: TipoReacao) {
    const r = await reagir(tipo, atual!.id);
    if (r === "login") {
      setAviso({ texto: "Entre para usar isto.", login: true });
      pedirLogin(MOTIVO_REACAO[tipo]);
    }
    else if (r === "erro") setAviso({ texto: "Não deu certo. Tente de novo." });
    else if (tipo === "support" && !reacoes.support.has(atual!.id)) setAviso({ texto: `Você apoia ${atual!.artistName}. Obrigado!` });
    else setAviso(null);
  }

  const botaoRodape = (tipo: TipoReacao, rotulo: string, Icone: typeof Heart) => {
    const ligado = reacoes[tipo].has(atual.id);
    return (
      <button
        key={tipo}
        type="button"
        onClick={() => void reacao(tipo)}
        aria-pressed={ligado}
        className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white/80 hover:bg-white/10 aria-pressed:text-brand"
      >
        <Icone className="size-6" weight={ligado ? "fill" : "regular"} aria-hidden="true" />
        {rotulo}
      </button>
    );
  };

  return (
    <dialog
      ref={ref}
      aria-label={`Tocando: ${atual.title}`}
      onClose={() => abrir(false)}
      className="tema-escuro m-0 size-full max-h-none max-w-none overflow-y-auto bg-night-900 text-white backdrop:bg-night-900"
    >
      <div
        className="flex min-h-full flex-col items-center gap-6 px-6 pb-8 pt-4"
        style={{ background: "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--ambiente) 22%, transparent), transparent 70%)" }}
      >
        <div className="flex w-full max-w-md items-center justify-between">
          <button type="button" onClick={() => abrir(false)} aria-label="Fechar player" className="flex size-11 items-center justify-center rounded-full hover:bg-white/10">
            <ChevronDown className="size-7" aria-hidden="true" />
          </button>
          <span className="text-sm font-semibold text-white/70">No ar</span>
          <button
            type="button"
            onClick={() => abrirEq()}
            aria-label="EQ: abrir o equalizador"
            data-testid="abrir-eq"
            className="flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3 text-sm font-bold tracking-wide text-white/90 hover:bg-white/10"
          >
            <SlidersVertical className="size-5" aria-hidden="true" />
            EQ
          </button>
        </div>

        {/* Vinil central com a capa como selo; gira devagar só tocando (#404). */}
        {luz ? (
          <CapaLuz capa={<Capa id={atual.id} title={atual.title} hasCover={atual.hasCover} className="size-full" />} tocando={tocando} className="w-[min(78vw,20rem)] md:mt-4" />
        ) : (
          <CapaVinil
            rotulo={<Capa id={atual.id} title={atual.title} hasCover={atual.hasCover} className="size-full" />}
            tocando={tocando}
            className="w-[min(78vw,20rem)] md:mt-4"
          />
        )}

        <div className="flex w-[min(86vw,24rem)] flex-col gap-1">
          <h2 className="text-balance text-2xl font-bold">{atual.title}</h2>
          <p className="text-white/70">{atual.artistName}</p>
          {estado === "limite" && <p role="status" className="text-sm text-brand-2">Limite diário atingido. Volte amanhã.</p>}
          {estado === "erro" && <p role="status" className="text-sm text-brand-2">Não foi possível tocar. Tente de novo.</p>}
        </div>

        <div className="flex w-[min(86vw,24rem)] flex-col gap-1">
          <Onda id={atual.id} />
          <div className="flex justify-between text-sm text-white/70 tabular-nums">
            <span>{mmss(t)}</span>
            <span>{duracao > 0 ? mmss(duracao) : "--:--"}</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <button type="button" onClick={anterior} aria-label="Faixa anterior" className="flex size-14 items-center justify-center rounded-full hover:bg-white/10">
            <SkipBack weight="fill" className="size-7 text-white" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={alternar}
            disabled={estado === "carregando"}
            aria-label={tocando ? "Pausar" : "Tocar"}
            className="foco-claro flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-night-900 shadow-[0_8px_16px_-6px_rgba(232,154,60,0.6)] disabled:opacity-60"
          >
            {tocando ? <Pause weight="fill" className="size-9 text-night-900" aria-hidden="true" /> : <Play weight="fill" className="size-9 text-night-900" aria-hidden="true" />}
          </button>
          <button type="button" onClick={proxima} aria-label="Próxima faixa" className="flex size-14 items-center justify-center rounded-full hover:bg-white/10">
            <SkipForward weight="fill" className="size-7 text-white" aria-hidden="true" />
          </button>
        </div>

        <div className="flex w-full max-w-md justify-around">
          {botaoRodape("like", "Curtir", Heart)}
          {botaoRodape("save", "Salvar", Bookmark)}
          {botaoRodape("support", "Apoiar", HeartHandshake)}
          <button type="button" onClick={() => setFilaAberta(true)} className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white/80 hover:bg-white/10">
            <ListMusic className="size-6" aria-hidden="true" />
            Fila
          </button>
          <button type="button" onClick={() => setCompartilhando(true)} className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white/80 hover:bg-white/10">
            <Share2 className="size-6" aria-hidden="true" />
            Compartilhar
          </button>
        </div>
        {aviso && (
          <p role="status" className="text-sm text-brand-2">
            {aviso.texto}{" "}
            {aviso.login && (
              <BotaoEntrar motivo={MOTIVO_REACAO.like} />
            )}
          </p>
        )}

        {atual.note && (
          <section aria-label="Notas do playlister" className="w-full max-w-md rounded-lg bg-white/10 px-4 py-3">
            <h3 className="text-sm font-semibold text-brand">Notas{atual.playlister ? ` de ${atual.playlister}` : " do playlister"}</h3>
            <p className="mt-1 text-pretty text-white/90">{atual.note}</p>
          </section>
        )}

        {ficha.length > 0 && (
          <details className="group w-full max-w-md rounded-lg bg-white/10 px-4 py-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold">
              Ficha técnica
              <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {ficha.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-white/70">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
      {compartilhando && (
        <PainelCompartilharAlvo
          caminho={`/faixa/${atual.id}?de=radio`}
          texto={`Tocando agora na radioOn: ${atual.title} — ${atual.artistName}`}
          cartao={cartaoDaFaixa(atual)}
          arquivo={`radioon-${atual.id}.jpg`}
          onFechar={() => setCompartilhando(false)}
        />
      )}
      <PainelFila aberto={filaAberta} aoFechar={() => setFilaAberta(false)} />
    </dialog>
  );
}
