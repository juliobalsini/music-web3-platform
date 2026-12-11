import { FolderOpen, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { CarrosselFaixas } from "@/components/carrossel-faixas";
import { ContinueOuvindo } from "@/components/continue-ouvindo";
import { ConviteVisitante } from "@/components/convite-visitante";
import { AneisKpi, EstadoVazio } from "@/components/ds";
import { ListaFaixas } from "@/components/lista-faixas";
import { ListaPlaylists, type ItemPlaylist } from "@/components/lista-playlists";
import { linha, Tela } from "@/components/ui";
import { seusGeneros, sugestoesDosGeneros } from "@/lib/biblioteca/regras";
import { dadosDemo, perfilDemoAtivo } from "@/lib/perfil/dados";
import { urlCapaPlaylist } from "@/lib/playlists/capa";
import { rotuloGenero } from "@/lib/radio/generos";
import { kpisOuvinte } from "@/lib/radio/kpis";
import { carregarRadio, continuarOuvindo, reacoesDoUsuario } from "@/lib/radio/queries";
import { contarCampo, recomendar } from "@/lib/radio/rules";
import { getSessaoAny } from "@/lib/session";

export const metadata = { title: "Biblioteca · radioOn" };

type Escuta = { track_id: string; seconds_listened: number; is_valid: boolean; started_at: string };
type PlaylistCrua = { id: string; title: string; is_public: boolean; cover_path: string | null; faixas: string[] };

const DUAS_SEMANAS = 14 * 86_400_000;

/** Linha de gêneros em pílulas (com % quando vêm das escutas); cada uma abre o Explorar filtrado. */
function LinhaGeneros({ titulo, itens }: { titulo: string; itens: { id: string; rotulo: string; pct?: number }[] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="seus-generos" className="flex flex-col gap-2">
      <h2 id="seus-generos" className="text-lg font-bold text-balance">{titulo}</h2>
      <ul className="flex flex-wrap gap-2" data-testid="seus-generos">
        {itens.map((g) => (
          <li key={g.id}>
            <Link
              href={`/explorar?genero=${g.id}`}
              className="foco-claro flex min-h-11 items-center gap-2 rounded-full bg-[var(--ds-surface)] px-4 font-semibold hover:bg-[var(--ds-surface-2)]"
              aria-label={g.pct !== undefined ? `${g.rotulo}, ${g.pct}% das suas escutas` : g.rotulo}
            >
              <span translate="no">{g.rotulo}</span>
              {g.pct !== undefined && <span aria-hidden="true" className="text-sm text-[var(--ds-destaque)] tabular-nums">{g.pct}%</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Conteudo() {
  const [radio, demo, sessaoBruta] = await Promise.all([carregarRadio(), perfilDemoAtivo(), getSessaoAny().catch(() => null)]);
  const agora = new Date().getTime();
  const sessao = demo ? null : sessaoBruta;
  const conta = sessao && !sessao.anonimo ? sessao : null;
  const dDemo = demo ? dadosDemo(radio, agora) : null;
  const userId = dDemo?.userId ?? sessao?.userId ?? null;

  const [reacoes, continuar, escutas, playlistsCruas] = await Promise.all([
    conta ? reacoesDoUsuario() : Promise.resolve(null),
    sessao ? continuarOuvindo(sessao.userId, radio.faixas) : Promise.resolve([]),
    dDemo
      ? Promise.resolve<Escuta[]>(dDemo.escutas)
      : sessao
        ? sessao.supabase
            .from("listen_events")
            .select("track_id,seconds_listened,is_valid,started_at")
            .eq("user_id", sessao.userId)
            .order("started_at", { ascending: false })
            .limit(500)
            .then(({ data }) => (data ?? []) as Escuta[], () => [] as Escuta[])
        : Promise.resolve<Escuta[]>([]),
    dDemo
      ? Promise.resolve<PlaylistCrua[]>(dDemo.playlists.filter((p) => !p.arquivada).map((p) => ({ ...p, cover_path: null })))
      : conta
        ? conta.supabase
            .from("playlists")
            .select("id,title,is_public,cover_path,playlist_tracks(track_id,position)")
            .eq("curator_id", conta.userId)
            .is("archived_at", null) // arquivadas (#271) ficam em Perfil › Playlister › Arquivadas
            .order("created_at", { ascending: false })
            .limit(30)
            .then(
              ({ data }) =>
                (data ?? []).map((p) => ({
                  id: p.id, title: p.title, is_public: p.is_public, cover_path: p.cover_path,
                  faixas: [...p.playlist_tracks].sort((x, y) => x.position - y.position).map((i) => i.track_id),
                })) as PlaylistCrua[],
              () => [] as PlaylistCrua[],
            )
        : Promise.resolve<PlaylistCrua[]>([]),
  ]);
  const logado = !!conta || !!dDemo;
  const curtidas = reacoes ? radio.faixas.filter((f) => reacoes.like.has(f.id)) : [];
  const porId = new Map(radio.faixas.map((f) => [f.id, f]));
  const lista: ItemPlaylist[] = playlistsCruas.map((p) => {
    const mosaico = p.faixas.flatMap((id) => porId.get(id) ?? []).slice(0, 4).map((f) => ({ id: f.id, title: f.title, hasCover: f.hasCover }));
    return { id: p.id, title: p.title, is_public: p.is_public, faixas: p.faixas.length, capa: urlCapaPlaylist(p.id, p.cover_path), mosaico };
  });
  const validos = [...radio.todasPlaylists.map((p) => p.id), ...radio.albuns.map((a) => a.id), ...radio.faixas.map((f) => f.artistId)];

  // Seu som da semana, Seus gêneros e Sugestões (#321): tudo derivado das próprias escutas.
  const recentes = escutas.some((e) => e.is_valid && agora - Date.parse(e.started_at) < DUAS_SEMANAS);
  const generos = seusGeneros(escutas, radio.faixas).flatMap((g) => {
    const rotulo = rotuloGenero(g.id);
    return rotulo ? [{ ...g, rotulo }] : [];
  });
  const populares = contarCampo(radio.faixas, (f) => f.genre)
    .slice(0, 5)
    .flatMap(({ id }) => {
      const rotulo = rotuloGenero(id);
      return rotulo ? [{ id, rotulo }] : [];
    });
  const ouvidas = new Set(escutas.map((e) => e.track_id));
  const dosGeneros = generos.length > 0 ? sugestoesDosGeneros(radio.faixas, generos.map((g) => g.id), ouvidas, userId) : [];
  // Sem faixa nova nos seus gêneros: as mais curtidas e ouvidas que você ainda não ouviu (outros gêneros).
  const sugestoes = dosGeneros.length > 0 ? dosGeneros : recomendar(radio.faixas.filter((f) => !ouvidas.has(f.id) && f.artistId !== userId), reacoes?.like ?? new Set<string>());
  const dicaSugestoes = dosGeneros.length > 0 ? "Dos seus gêneros, ainda não ouvidas" : generos.length > 0 ? "Para variar: outros gêneros, ainda não ouvidas" : "As mais curtidas e ouvidas, para começar";

  return (
    <>
      <h1 className="text-2xl font-semibold text-balance">Biblioteca</h1>
      {!logado && (
        <div className="rounded-2xl bg-tinta/10 p-4">
          <ConviteVisitante compacto />
        </div>
      )}
      <ContinueOuvindo faixas={radio.faixas} servidor={continuar} validos={validos} />
      {recentes && (
        <section aria-labelledby="som-da-semana-bib" className="flex flex-col gap-2" data-testid="som-da-semana">
          <h2 id="som-da-semana-bib" className="text-lg font-bold text-balance">Seu som da semana</h2>
          <AneisKpi rotulo="Resumo da semana" itens={kpisOuvinte(escutas, radio.faixas, agora, (id) => rotuloGenero(id) ?? id)} />
        </section>
      )}
      {generos.length > 0 ? <LinhaGeneros titulo="Seus gêneros" itens={generos} /> : <LinhaGeneros titulo="Gêneros para começar" itens={populares} />}
      <CarrosselFaixas
        titulo="Sugestões para você"
        dica={dicaSugestoes}
        faixas={sugestoes}
      />
      {logado && (
        <>
          {curtidas.length > 0 && <ListaFaixas faixas={curtidas} rotulo="Curtidas" />}
          <section aria-label="Playlists" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-balance">Suas playlists</h2>
              <Link href="/playlist/nova" aria-label="Criar playlist" className="foco-claro flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque">
                <Plus className="size-5" aria-hidden="true" />
              </Link>
            </div>
            {lista.length === 0 ? (
              <EstadoVazio
                titulo="Nenhuma playlist ainda"
                texto="Junte suas faixas favoritas e ouça na ordem que quiser."
                acao={
                  <Link href="/playlist/nova" className="foco-claro flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-br from-brand to-brand-2 px-5 font-bold text-sobre-destaque">
                    <Plus className="size-5" aria-hidden="true" /> Criar playlist
                  </Link>
                }
              />
            ) : (
              <ListaPlaylists itens={lista} />
            )}
          </section>
          <Link href="/meus-envios" className={`${linha} min-h-12 font-semibold`}>
            <span className="flex items-center gap-3"><FolderOpen className="size-5 text-brand" aria-hidden="true" />Meus envios</span>
            <span aria-hidden="true">›</span>
          </Link>
        </>
      )}
    </>
  );
}

export default function BibliotecaPage() {
  return (
    <Tela>
      <Suspense fallback={<h1 className="text-2xl font-semibold">Biblioteca</h1>}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}
