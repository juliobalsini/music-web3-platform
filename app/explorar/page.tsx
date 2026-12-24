import Link from "next/link";
import { Suspense } from "react";

import { Busca } from "@/components/busca";
import { LinhaStories } from "@/components/faixa-stories";
import { CartoesColoridos } from "@/components/cartoes-explorar";
import { CarrosselFaixas } from "@/components/carrossel-faixas";
import { GradeAlbuns } from "@/components/grades";
import { HubPlaylists } from "@/components/hub-playlists";
import { ListaFaixas } from "@/components/lista-faixas";
import { EstadoVazio, PlaylistersEmAlta, PlaylistsDaSemana } from "@/components/secoes-radio";
import { TodasAsFaixas } from "@/components/todas-as-faixas";
import { Tela } from "@/components/ui";
import { CarrosselPlaylists, QuemFaz } from "@/components/vitrine-playlists";
import { nav3Ativa } from "@/lib/nav3";
import { quemFaz } from "@/lib/playlists/vitrine";
import { fotosDePerfis } from "@/lib/stories/bio-queries";
import { carregarRadio, reacoesDoUsuario } from "@/lib/radio/queries";
import { lerClima, lerGenero, rotuloClima, rotuloGenero } from "@/lib/radio/generos";
import { seguidosDe, seguidosDemo } from "@/lib/seguir/queries";
import { getSessaoAny } from "@/lib/session";
import { storiesDePlaylist } from "@/lib/stories/playlist";
import { MIN_FAIXAS_PUBLICAR } from "@/lib/playlists/rules";
import { carregarBios } from "@/lib/stories/bio-queries";
import { faixasDosStories as mapaFaixas } from "@/lib/stories/faixas";
import { carregarStories } from "@/lib/stories/queries";
import { storiesAtivos } from "@/lib/stories/rules";
import { buscar, contarCampo, lerBusca, recomendar } from "@/lib/radio/rules";

export const metadata = { title: "Explorar · radioOn" };

async function Conteudo({ q, genero, clima }: { q: string; genero: string | null; clima: string | null }) {
  // Vitrine (sem busca nem filtro): o que não depende do catálogo sai junto com ele (#354, menos idas em série).
  const vitrine = !q && !genero && !clima;
  const [radio, todos, seguidos, reacoes] = await Promise.all([
    carregarRadio(),
    vitrine ? carregarStories().catch(() => []) : [],
    vitrine ? meusSeguidos() : [],
    vitrine ? reacoesDoUsuario() : null,
  ]);
  if (radio.faixas.length === 0 && radio.playlists.length === 0) return <EstadoVazio />;
  if (genero || clima) {
    const rotulo = genero ? rotuloGenero(genero) : rotuloClima(clima);
    const faixas = radio.faixas.filter((f) => (genero ? f.genre === genero : f.mood === clima));
    return (
      <>
        <Link href="/explorar" className="flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2">Voltar ao Explorar</Link>
        <h2 className="text-xl font-bold">{genero ? "Gênero" : "Clima"}: {rotulo}</h2>
        <ListaFaixas rotulo={`Faixas de ${rotulo}`} faixas={faixas} vazio="Nenhuma faixa aqui ainda." />
      </>
    );
  }
  if (q) {
    const faixas = buscar(radio.faixas, q, (f) => [f.title, f.artistName, f.album, f.performers, f.composer]);
    const playlists = buscar(radio.playlists, q, (p) => [p.title, p.curator]);
    const playlisters = buscar(radio.playlisters, q, (p) => [p.name]);
    if (faixas.length + playlists.length + playlisters.length === 0) {
      return <p role="status" className="text-tinta/70">Nada encontrado para “{q}”. Tente outro nome.</p>;
    }
    return (
      <>
        {faixas.length > 0 && (
          <section aria-label="Faixas encontradas" className="flex flex-col gap-1">
            <h2 className="text-lg font-bold">Faixas</h2>
            <ListaFaixas rotulo="Faixas encontradas" faixas={faixas} />
          </section>
        )}
        {playlists.length > 0 && <PlaylistsDaSemana titulo="Playlists" lista={playlists} />}
        {playlisters.length > 0 && <PlaylistersEmAlta lista={playlisters} />}
      </>
    );
  }
  const agora = new Date().getTime();
  // Tudo em paralelo: cada consulta ao Supabase é uma ida e volta (e, com a rede falhando, ~7 s de retentativas).
  const pessoas = quemFaz(radio.faixas, radio.todasPlaylists);
  const [biosArtistas, fotos] = await Promise.all([
    carregarBios(radio.faixas),
    fotosDePerfis(pessoas.map((p) => p.id)).catch(() => new Map<string, string>()),
  ]);
  const stories = storiesAtivos(todos, agora);
  const bios = [...biosArtistas, ...storiesDePlaylist(radio.todasPlaylists, agora, MIN_FAIXAS_PUBLICAR)];
  const faixasDosStories = mapaFaixas(radio.faixas, [...stories, ...bios]);
  const curtidas = reacoes?.like ?? new Set<string>();
  const paraVoce = recomendar(radio.faixas, curtidas);
  const generos = contarCampo(radio.faixas, (f) => f.genre).flatMap(({ id, total }) => (rotuloGenero(id) ? [{ id, rotulo: rotuloGenero(id)!, href: `/explorar?genero=${id}`, detalhe: `${total} ${total === 1 ? "faixa" : "faixas"}` }] : []));
  const climas = contarCampo(radio.faixas, (f) => f.mood).flatMap(({ id, total }) => (rotuloClima(id) ? [{ id, rotulo: rotuloClima(id)!, href: `/explorar?clima=${id}`, detalhe: `${total} ${total === 1 ? "faixa" : "faixas"}` }] : []));
  const salvos = await nav3Ativa();
  const curtidasFaixas = radio.faixas.filter((f) => curtidas.has(f.id));
  return (
    <>
      {/* Navegação v3 (#475): "Seus salvos" na 1ª linha, o que era pessoal na Biblioteca. */}
      {salvos && (
        <section aria-label="Seus salvos" data-testid="seus-salvos" className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-balance">Seus salvos</h2>
          <ul className="flex flex-wrap gap-2">
            {["Curtidas", "Playlists", "Continuar ouvindo"].map((r) => (
              <li key={r}>
                <Link href="/biblioteca" className="foco-claro flex min-h-11 items-center rounded-full bg-[var(--ds-surface)] px-4 font-semibold hover:bg-[var(--ds-surface-2)]">{r}</Link>
              </li>
            ))}
          </ul>
          {curtidasFaixas.length > 0 && <CarrosselFaixas titulo="Curtidas" faixas={curtidasFaixas} />}
        </section>
      )}
      {/* Navegação v3 (#475): sem a linha Stories no Explorar (fica na Rádio). */}
      {!salvos && <LinhaStories modo="explorar" bios={bios} postados={stories} seguidos={seguidos} faixas={faixasDosStories} agora={agora} />}
      <CarrosselFaixas titulo="Para você" dica={curtidas.size > 0 ? "Com base nas faixas e gêneros que você curtiu" : "As mais curtidas e ouvidas, para começar"} faixas={paraVoce} />
      <CarrosselFaixas titulo="Descobertas" dica={radio.descobertasCuradas ? "Pouco ouvidas, escolhidas por playlisters" : "As faixas menos ouvidas"} faixas={radio.descobertas} />
      <CarrosselFaixas
        titulo="Em alta"
        dica={radio.emAlta.length > 0 ? "As mais ouvidas da semana" : "Ainda sem ranking: mais recentes"}
        faixas={radio.emAlta.length > 0 ? radio.emAlta.map((r) => r.faixa) : radio.novidades}
      />
      <CarrosselFaixas titulo="Novidades" dica="Acabaram de chegar" faixas={radio.novidades} />
      {/* Vitrine (#338): artistas e playlisters lado a lado, com foto; playlists em carrossel de capas. */}
      <QuemFaz lista={pessoas} fotos={fotos} />
      <CarrosselPlaylists titulo="Playlists" apoio="As mais ouvidas do mês" lista={radio.playlists} testId="carrossel-playlists" />
      <HubPlaylists hub={radio.hub} />
      <CartoesColoridos titulo="Gêneros" itens={generos} />
      <CartoesColoridos titulo="Climas" itens={climas} />
      {/* #432: álbuns e a lista completa de faixas saíram dos chips da Rádio e vivem aqui. */}
      {radio.albuns.length > 0 && <GradeAlbuns lista={radio.albuns} />}
      <TodasAsFaixas faixas={radio.faixas} />
    </>
  );
}

async function meusSeguidos(): Promise<string[]> {
  try {
    const s = await getSessaoAny();
    const reais = s && !s.anonimo ? await seguidosDe(s.supabase, s.userId) : [];
    return [...new Set([...reais, ...(await seguidosDemo())])];
  } catch {
    return [];
  }
}

export default function ExplorarPage({ searchParams }: PageProps<"/explorar">) {
  return (
    <Tela>
      <h1 className="text-2xl font-semibold text-balance">Explorar</h1>
      <Suspense>
        <Resultado searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

async function Resultado({ searchParams }: Pick<PageProps<"/explorar">, "searchParams">) {
  const sp = await searchParams;
  const q = lerBusca(sp.q);
  const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const genero = lerGenero(um(sp.genero)) ?? null;
  const clima = lerClima(um(sp.clima)) ?? null;
  return (
    <>
      <Busca valor={q} />
      <Conteudo q={q} genero={genero} clima={clima} />
    </>
  );
}
