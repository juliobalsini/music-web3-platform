/* eslint-disable @next/next/no-img-element -- fotos de perfil (Google ou rota própria), sem otimizador (cota). */
import { BookmarkSimpleIcon as Bookmark, EyeSlashIcon as EyeOff, HeadphonesIcon as Headphones, PlaylistIcon as ListMusic, PencilSimpleIcon as Pencil, PlusIcon as Plus } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { AbasPerfil } from "@/components/abas-perfil";
import { Capa } from "@/components/capa";
import { MenuEnvio } from "@/components/envios";
import { ConviteVisitante } from "@/components/convite-visitante";
import { AneisKpi, ColunasPorDia, GraficoCircular } from "@/components/ds";
import { BarraOrigem, Bloco, CapasComNumero, Destaque, Numero, Numeros } from "@/components/painel-dono";
import { EXTRAS_VAZIOS, numerosExtras, numerosExtrasDemo } from "@/lib/perfil/numeros-queries";
import { LinhaPessoas } from "@/components/perfil-linhas";
import { PerfilDeArtista, PerfilDeOuvinte } from "@/components/perfil-identidades";
import { linha, Mensagem, Tela } from "@/components/ui";
import { SelosPapel } from "@/components/selos-papel";
import { derivarPapeis, type Papel } from "@/lib/identidade/papeis";
import { contagem } from "@/lib/envios/rules";
import { escutasDaPlaylist, lerAba } from "@/lib/perfil/abas";
import { abasDoDono, faixasDaSemana, numeroCurto, playlistEmAlta, porcentagens, semanaDoOuvinte, textoHoras } from "@/lib/perfil/painel";
import { artistasDasPlaylists, type PessoaLinha } from "@/lib/perfil/publico";
import { ladoPublicoV2 } from "@/lib/perfil/publico-queries";
import { carregarDadosPerfil, dadosDemo, perfilDemoAtivo, type DadosPerfil } from "@/lib/perfil/dados";
import { descobertasDaSemana, diasSeguidos, fatiasDeGeneros, minutosPorDia, perfilSonoro } from "@/lib/radio/perfil";
import { kpisArtista } from "@/lib/radio/kpis";
import { carregarRadio } from "@/lib/radio/queries";
import { rotuloGenero } from "@/lib/radio/generos";
import { resumoSemana } from "@/lib/radio/rules";
import { CriarDestaque } from "@/components/criar-destaque";
import { DestaquesDoDono } from "@/components/destaques-do-dono";
import { LinhaStories } from "@/components/faixa-stories";
import { destaquesDoDono, type DestaqueDoDono } from "@/lib/stories/destaques-queries";
import { perfisResumidos } from "@/lib/stories/bio-queries";
import { faixasDosStories } from "@/lib/stories/faixas";
import { type Story, idsDaPlataforma, podePublicarStory, separarArquivo } from "@/lib/stories/rules";
import type { PainelArtista } from "@/lib/tracks/queries";

export const metadata = { title: "Perfil · radioOn" };

/** Título de seção do Perfil com o botão + (leva à criação). */
function SecaoTitulo({ titulo, href, rotulo }: { titulo: string; href: string; rotulo: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{titulo}</h2>
      <Link href={href} aria-label={rotulo} className="foco-claro flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque">
        <Plus className="size-5" aria-hidden="true" />
      </Link>
    </div>
  );
}


/** Foto redonda do perfil (ou a inicial do nome, sem foto). */
function Avatar({ foto, nome, tamanho }: { foto: string | null; nome: string; tamanho: "g" | "p" }) {
  const cls = tamanho === "g" ? "size-16 text-2xl" : "size-10 text-base";
  return foto ? (
    <img src={foto} alt="" width={tamanho === "g" ? 64 : 40} height={tamanho === "g" ? 64 : 40} loading={tamanho === "p" ? "lazy" : undefined} referrerPolicy="no-referrer" className={`${cls} shrink-0 rounded-full bg-[var(--ds-surface-2)] object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${cls} flex shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface-2)] font-bold text-[var(--ds-destaque)]`}>
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

/** Cabeçalho do próprio perfil: foto, nome, selos, seguidores/seguindo e editar. */
function Cabecalho({ id, nome, foto, papeis, seguidores, seguindo }: { id: string; nome: string; foto: string | null; papeis: Papel[]; seguidores: number; seguindo: number }) {
  return (
    <header className="flex items-center gap-4">
      <Avatar foto={foto} nome={nome} tamanho="g" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 translate="no" className="truncate text-2xl font-semibold">{nome}</h1>
        <SelosPapel papeis={papeis} />
        <p className="text-sm text-[var(--ds-texto-2)] tabular-nums" data-testid="seguidores">
          {contagem(seguidores, "seguidor", "seguidores")} · {seguindo.toLocaleString("pt-BR")} seguindo
        </p>
      </div>
      <Link href={`/perfil/${id}`} aria-label="Ver e editar seu perfil" data-testid="ver-perfil" className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]">
        <Pencil className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}

/** Suas faixas (#385), fora das abas de estatística (#406): ⋯ com editar título e apagar, só para o dono. */
function SuasFaixas({ painel }: { painel: PainelArtista }) {
  return (
    <>
      <section aria-label="Suas faixas" data-testid="suas-faixas" className="flex flex-col gap-2">
        <SecaoTitulo titulo="Suas faixas" href="/enviar" rotulo="Enviar música" />
        <ul className="flex flex-col gap-1">
          {painel.faixas.map(({ faixa, metrica }) => (
            <li key={faixa.id} className="flex items-center gap-1">
              <Link href={`/faixa/${faixa.id}`} className={`${linha} min-h-14 min-w-0 flex-1 justify-start gap-3`}>
                <Capa id={faixa.id} title={faixa.title} hasCover={!!faixa.hasCover} className="size-12" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{faixa.title}</span>
                  <span className="truncate text-sm text-[var(--ds-texto-2)] tabular-nums">
                    {contagem(metrica.escutas, "reprodução", "reproduções")} · {contagem(metrica.ouvintes, "ouvinte", "ouvintes")}
                  </span>
                </span>
              </Link>
              <MenuEnvio tipo="faixa" id={faixa.id} titulo={faixa.title} compartilhavel />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

type PlaylistDoPlaylister = { id: string; title: string; faixas: number; salvos: number; escutas: number };

/** Fora do perfil (#271; nome sem "arquivo", #385): só o dono vê; abrir a playlist leva ao ⋯ com Republicar. */
function PlaylistsArquivadas({ itens }: { itens: { id: string; title: string }[] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="playlists-arquivadas" data-testid="playlists-arquivadas" className="flex flex-col gap-2">
      <h2 id="playlists-arquivadas" className="text-lg font-bold">Fora do perfil</h2>
      <ul className="flex flex-col gap-2">
        {itens.map((p) => (
          <li key={p.id}>
            <Link href={`/playlist/${p.id}`} className={`${linha} min-h-12`}>
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <EyeOff className="size-5 shrink-0 text-[var(--ds-texto-2)]" aria-hidden="true" />
                <span className="truncate font-medium">{p.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Suas playlists publicadas (gestão, fora das abas de estatística, #406) e as que estão fora do perfil. */
function SuasPlaylists({ publicadas, arquivadas }: { publicadas: PlaylistDoPlaylister[]; arquivadas: { id: string; title: string }[] }) {
  if (publicadas.length === 0) return <PlaylistsArquivadas itens={arquivadas} />;
  return (
    <>
      <section aria-label="Playlists publicadas" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Suas playlists</h2>
          <Link href="/playlist/nova" aria-label="Nova playlist" data-testid="nova-playlist" className="foco-claro flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque">
            <Plus className="size-5" aria-hidden="true" />
          </Link>
        </div>
        <ul className="flex flex-col gap-2">
          {publicadas.map((p) => (
            <li key={p.id}>
              <Link href={`/playlist/${p.id}`} className={`${linha} min-h-14 flex-wrap`}>
                <span className="flex min-w-0 flex-1 basis-40 items-center gap-2">
                  <ListMusic className="size-5 shrink-0 text-[var(--ds-destaque)]" aria-hidden="true" />
                  <span className="truncate font-medium">{p.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-sm text-[var(--ds-texto-2)] tabular-nums">
                  <span className="flex items-center gap-1">
                    <Bookmark className="size-4" aria-hidden="true" />
                    <span aria-hidden="true">{p.salvos.toLocaleString("pt-BR")}</span>
                    <span className="sr-only">{contagem(p.salvos, "salvamento", "salvamentos")}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Headphones className="size-4" aria-hidden="true" />
                    <span aria-hidden="true">{p.escutas.toLocaleString("pt-BR")}</span>
                    <span className="sr-only">{contagem(p.escutas, "escuta das faixas", "escutas das faixas")}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <PlaylistsArquivadas itens={arquivadas} />
    </>
  );
}

async function Conteudo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [radio, demo] = await Promise.all([carregarRadio(), perfilDemoAtivo()]);
  const agoraMs = new Date().getTime();
  const dados: DadosPerfil | null = demo ? dadosDemo(radio, agoraMs) : await carregarDadosPerfil();
  if (!dados) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-balance">Perfil</h1>
        <ConviteVisitante />
      </>
    );
  }
  const { userId, role, anonimo, conta, painel } = dados;
  const pedida = lerAba((await searchParams).aba);

  const meusStories: Story[] = dados.stories.filter((st) => !st.hidden).map((st) => ({
    id: st.id, authorId: userId, authorName: "Você", isPlatform: false, body: st.body, hasImage: false, trackId: st.track_id, clipStart: null, createdAt: st.created_at,
  }));
  // #271: 24 h no ar; os vencidos vão para o Arquivo (só o dono vê).
  const { noAr: storiesNoAr, arquivados: storiesArquivados } = separarArquivo(meusStories, agoraMs);
  // Demo (E2E): um destaque fictício para testar "Remover" sem gravar nada.
  const meusDestaques: DestaqueDoDono[] = storiesArquivados.length === 0 ? [] : demo ? [{ id: "00000000-0000-4000-8000-00000000d511", titulo: "Turnê" }] : await destaquesDoDono(userId);
  const escutas = dados.escutas;
  const plays = new Map(radio.faixas.map((f) => [f.id, f.plays]));
  const faixaPorId = new Map(radio.faixas.map((f) => [f.id, f]));
  const artistaDe = new Map(radio.faixas.map((f) => [f.id, f.artistId]));
  // Estatísticas privadas (só o dono lê as próprias escutas).
  const semana = resumoSemana(escutas, radio.faixas, agoraMs, 50);
  const generos = fatiasDeGeneros(semana.generos, (id) => rotuloGenero(id) ?? id);
  const descobertas = descobertasDaSemana(escutas, radio.faixas, agoraMs);
  const sonoro = perfilSonoro(generos, semana.escutas, descobertas);
  const sequencia = diasSeguidos(escutas, agoraMs);
  const minutosDia = minutosPorDia(escutas, agoraMs);
  const numerosSemana = semanaDoOuvinte(escutas, agoraMs);
  const topArtistas = porcentagens(semana.artistas.slice(0, 5).map((a) => ({ ...a, valor: a.escutas })));
  const faixasSemana = faixasDaSemana(escutas, new Set(faixaPorId.keys()), agoraMs);

  // Identidades: Artista = tem faixa publicada; Playlister = tem playlist publicada.
  const ehArtista = !anonimo && !!painel && painel.faixas.length > 0;
  const comFaixas = dados.playlists.filter((p) => p.faixas.length > 0);
  const publicadas = comFaixas.filter((p) => p.is_public && !p.arquivada);
  const arquivadas = dados.playlists.filter((p) => p.arquivada);
  const ehPlaylister = publicadas.length > 0;
  const resumoPl = (p: DadosPerfil["playlists"][number]) => ({ id: p.id, title: p.title, faixas: p.faixas.length, salvos: radio.salvos[p.id] ?? 0, escutas: escutasDaPlaylist(p.faixas, plays) });
  const minhasPlaylists = publicadas.map(resumoPl);
  // #398: todo mundo é Ouvinte; Artista e Playlister são conquistas (faixa publicada, playlist pública) ou o papel salvo.
  const papeis = derivarPapeis({ role, faixasPublicadas: ehArtista ? 1 : 0, playlistsPublicas: ehPlaylister ? 1 : 0 });
  const publicaStory = podePublicarStory(role, userId, idsDaPlataforma(process.env.PLATFORM_STORY_IDS), papeis).pode;

  // Fãs (artista) e artistas que o playlister ajudou a descobrir: as mesmas consultas do perfil público (#405).
  const v2 = ehArtista || ehPlaylister ? await ladoPublicoV2(userId, radio, { trackIds: ehArtista ? painel!.faixas.map((f) => f.faixa.id) : [], playlistIds: publicadas.map((p) => p.id) }).catch(() => null) : null;
  // #427: origem das escutas, faixas que seguram o ouvinte nas suas playlists e números dos stories.
  const extras = anonimo
    ? EXTRAS_VAZIOS
    : demo
      ? numerosExtrasDemo([...new Set(publicadas.flatMap((p) => p.faixas))])
      : await numerosExtras(
          userId,
          {
            trackIds: ehArtista ? painel!.faixas.map((f) => f.faixa.id) : [],
            playlistIds: publicadas.map((p) => p.id),
            storyIds: dados.stories.map((st) => st.id),
            duracao: new Map(radio.faixas.flatMap((f) => (f.durationSec ? [[f.id, f.durationSec] as const] : []))),
          },
          agoraMs,
        ).catch(() => EXTRAS_VAZIOS);
  const { vistas, votos } = extras.stories;
  const numerosStories = (vistas > 0 || votos > 0) && (
    <Bloco titulo="Seus stories">
      <Numeros>
        {vistas > 0 && <Numero valor={numeroCurto(vistas)} rotulo={vistas === 1 ? "visualização" : "visualizações"} testId="stories-vistas" />}
        {votos > 0 && <Numero valor={numeroCurto(votos)} rotulo={votos === 1 ? "voto na enquete" : "votos na enquete"} testId="stories-votos" />}
      </Numeros>
    </Bloco>
  );
  const idsFas = ehArtista ? (v2?.fas ?? []) : [];
  const idsDescobertos = ehPlaylister && v2 ? artistasDasPlaylists(v2.faixasDasPlaylists, artistaDe, userId) : [];
  const nomesRadio: Record<string, string> = {};
  for (const f of radio.faixas) nomesRadio[f.artistId] ??= f.artistName;
  const ids = [...new Set([...topArtistas.map((a) => a.id), ...idsFas, ...idsDescobertos])];
  const pessoas = ids.length > 0 ? await perfisResumidos(ids, nomesRadio).catch(() => new Map<string, { nome: string; foto: string | null }>()) : new Map<string, { nome: string; foto: string | null }>();
  const linhaPessoas = (lista: { id: string; apoio?: string }[]): PessoaLinha[] =>
    lista.flatMap((p) => {
      const r = pessoas.get(p.id);
      return r ? [{ id: p.id, ...r, apoio: p.apoio }] : [];
    });

  // Aba Ouvinte (#406): só números, gráficos, fotos e capas; bloco sem dado some.
  const temMinutos = minutosDia.some((d) => d.valor > 0);
  const ouvinteStats = (
    <>
      {(numerosSemana.minutos > 0 || sequencia > 0) && (
        <Numeros>
          {numerosSemana.minutos > 0 && <Numero valor={textoHoras(numerosSemana.minutos)} rotulo="ouvidas na semana" variacao={numerosSemana.variacao} testId="horas-semana" />}
          {numerosSemana.faixas > 0 && <Numero valor={numerosSemana.faixas.toLocaleString("pt-BR")} rotulo={numerosSemana.faixas === 1 ? "faixa" : "faixas"} />}
          {sequencia > 0 && <Numero valor={sequencia.toLocaleString("pt-BR")} rotulo={sequencia === 1 ? "dia ouvindo" : "dias seguidos"} testId="sequencia" />}
        </Numeros>
      )}
      {temMinutos && (
        <Bloco titulo="Minutos por dia">
          <ColunasPorDia rotulo="Minutos ouvidos por dia" dados={minutosDia} />
        </Bloco>
      )}
      {generos.length > 0 && (
        <Bloco titulo="Gêneros">
          <GraficoCircular rotulo="Gêneros da semana" dados={generos} tamanho={112} />
        </Bloco>
      )}
      <LinhaPessoas titulo="Artistas mais ouvidos" pessoas={linhaPessoas(topArtistas.map((a) => ({ id: a.id, apoio: `${a.pct}%` })))} testId="artistas-mais-ouvidos" />
      <BarraOrigem titulo="De onde vem o que você ouve" dados={extras.origemOuvinte} testId="origem-ouvinte" />
      <CapasComNumero
        titulo="Faixas da semana"
        testId="faixas-semana"
        itens={faixasSemana.map(({ id, vezes }) => {
          const f = faixaPorId.get(id)!;
          return { id, titulo: f.title, numero: `${vezes}×`, href: `/faixa/${id}`, faixa: { hasCover: !!f.hasCover } };
        })}
      />
      {!ehArtista && numerosStories}
    </>
  );

  // Aba Artista: ouvintes e reproduções da semana, faixa top, presença em playlists, Fãs e a evolução.
  const r = painel?.resumo;
  const artistaStats = r ? (
    <>
      {(r.semana > 0 || r.semanaAnterior > 0) && <AneisKpi rotulo="Números da semana" itens={kpisArtista(r)} />}
      {/* Os anéis já trazem ouvintes e reproduções; sem anéis (semana vazia), os totais em número grande. */}
      {((r.semana === 0 && r.semanaAnterior === 0 && r.reproducoes > 0) || dados.emPlaylists > 0) && (
        <Numeros>
          {r.semana === 0 && r.semanaAnterior === 0 && r.ouvintes > 0 && <Numero valor={numeroCurto(r.ouvintes)} rotulo={r.ouvintes === 1 ? "ouvinte" : "ouvintes"} />}
          {r.semana === 0 && r.semanaAnterior === 0 && r.reproducoes > 0 && <Numero valor={numeroCurto(r.reproducoes)} rotulo={r.reproducoes === 1 ? "reprodução" : "reproduções"} />}
          {dados.emPlaylists > 0 && <Numero valor={numeroCurto(dados.emPlaylists)} rotulo={dados.emPlaylists === 1 ? "em playlist" : "em playlists"} testId="em-playlists" />}
        </Numeros>
      )}
      {r.maisTocada && r.maisTocada.reproducoes > 0 && (
        <Destaque
          testId="faixa-top"
          id={r.maisTocada.id}
          titulo={r.maisTocada.title}
          rotulo="Faixa top"
          numero={numeroCurto(r.maisTocada.reproducoes)}
          apoio={r.maisTocada.reproducoes === 1 ? "reprodução" : "reproduções"}
          href={`/faixa/${r.maisTocada.id}`}
          faixa={{ hasCover: !!faixaPorId.get(r.maisTocada.id)?.hasCover }}
        />
      )}
      <BarraOrigem titulo="De onde vêm os ouvintes" dados={extras.origemArtista} testId="origem-artista" />
      <LinhaPessoas titulo="Fãs" pessoas={linhaPessoas(idsFas.map((id) => ({ id })))} testId="fas" />
      {r.dias.some((d) => d.valor > 0) && (
        <Bloco titulo="Evolução da semana">
          <ColunasPorDia rotulo="Reproduções por dia" dados={r.dias} />
        </Bloco>
      )}
      {numerosStories}
    </>
  ) : role === "artist" && painel === null ? (
    <Mensagem>Seus números estão indisponíveis agora. Tente de novo em instantes.</Mensagem>
  ) : null;

  // Aba Playlister: escutas geradas, salvamentos, playlist em alta, capas com escutas e artistas que ajudou a descobrir.
  const escutasGeradas = minhasPlaylists.reduce((n, p) => n + p.escutas, 0);
  const salvamentos = minhasPlaylists.reduce((n, p) => n + p.salvos, 0);
  const emAlta = playlistEmAlta(minhasPlaylists);
  const playlisterStats = (
    <>
      {(escutasGeradas > 0 || salvamentos > 0) && (
        <Numeros>
          {escutasGeradas > 0 && <Numero valor={numeroCurto(escutasGeradas)} rotulo="escutas geradas" testId="escutas-geradas" />}
          {salvamentos > 0 && <Numero valor={numeroCurto(salvamentos)} rotulo={salvamentos === 1 ? "salvamento" : "salvamentos"} />}
        </Numeros>
      )}
      {emAlta && <Destaque testId="playlist-em-alta" id={emAlta.id} titulo={emAlta.title} rotulo="Em alta" numero={numeroCurto(emAlta.escutas)} apoio="escutas das faixas" href={`/playlist/${emAlta.id}`} />}
      <CapasComNumero
        titulo="Escutas por playlist"
        testId="capas-playlists"
        itens={minhasPlaylists.filter((p) => p.escutas > 0).length < 2 ? [] : minhasPlaylists.filter((p) => p.escutas > 0).sort((a, b) => b.escutas - a.escutas).map((p) => ({ id: p.id, titulo: p.title, numero: numeroCurto(p.escutas), href: `/playlist/${p.id}` }))}
      />
      <CapasComNumero
        titulo="Faixas que seguram o ouvinte"
        testId="faixas-que-seguram"
        itens={extras.seguram.flatMap(({ id, pct }) => {
          const f = faixaPorId.get(id);
          return f ? [{ id, titulo: f.title, numero: `${pct}%`, href: `/faixa/${id}`, faixa: { hasCover: !!f.hasCover } }] : [];
        })}
      />
      <LinhaPessoas titulo="Artistas que você ajudou a descobrir" pessoas={linhaPessoas(idsDescobertos.map((id) => ({ id })))} testId="artistas-descobertos" />
    </>
  );

  // Fora das abas (que são só estatística): stories, faixas, playlists e os ajustes do perfil.
  const stories = !anonimo && (
    <section aria-label="Meus stories" className="flex flex-col gap-2">
      <SecaoTitulo titulo="Meus stories" href={publicaStory ? "/stories/novo" : "/playlist/nova"} rotulo={publicaStory ? "Novo story" : "Criar playlist"} />
      {storiesNoAr.length > 0 && (
        <LinhaStories modo="autor" titulo="" rotulo="Stories no ar" bios={[]} postados={storiesNoAr} seguidos={[]} faixas={faixasDosStories(radio.faixas, storiesNoAr)} agora={agoraMs} />
      )}
      {storiesArquivados.length > 0 && (
        <div className="mt-2 flex flex-col gap-2" data-testid="stories-arquivados">
          <h3 className="text-base font-bold">Anteriores</h3>
          <LinhaStories modo="autor" titulo="" rotulo="Stories anteriores" bios={[]} postados={storiesArquivados} seguidos={[]} faixas={faixasDosStories(radio.faixas, storiesArquivados)} agora={agoraMs} />
          <CriarDestaque
            titulos={meusDestaques.map((d) => d.titulo)}
            stories={storiesArquivados.map((st) => ({
              id: st.id,
              rotulo: st.body?.split("\n")[0] || (st.trackId ? (radio.faixas.find((f) => f.id === st.trackId)?.title ?? "Story") : "Story"),
              data: new Date(st.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
            }))}
          />
          <DestaquesDoDono destaques={meusDestaques} />
        </div>
      )}
    </section>
  );

  // Visitante anônimo: só a estatística de ouvinte (sem conta não há identidade de artista nem playlister).
  if (anonimo || !conta) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-balance">Perfil</h1>
        <div className="flex flex-col gap-6" data-testid="painel-ouvinte">{ouvinteStats}</div>
        <ConviteVisitante compacto />
        <PerfilDeOuvinte sonoro={sonoro} comConta={dados.comConta} />
      </>
    );
  }

  const abas = abasDoDono({ artista: ehArtista || (role === "artist" && painel === null), playlister: ehPlaylister });
  const inicial = pedida && abas.includes(pedida) ? pedida : "ouvinte";
  return (
    <>
      <Cabecalho id={userId} nome={conta.nome} foto={conta.foto} papeis={papeis} seguidores={dados.seguidores} seguindo={dados.seguindo} />
      <AbasPerfil abas={abas} inicial={inicial} pedida={pedida !== null && abas.includes(pedida)} lembrar paineis={{ ouvinte: ouvinteStats, artista: artistaStats, playlister: playlisterStats }} />
      <div className="flex flex-col gap-8" data-testid="seus-conteudos">
        {ehArtista && painel && <SuasFaixas painel={painel} />}
        <SuasPlaylists publicadas={minhasPlaylists} arquivadas={arquivadas.map((p) => ({ id: p.id, title: p.title }))} />
        {stories}
        {dados.stories.some((st) => st.hidden) && <p className="text-sm text-[var(--ds-texto-2)]">Há stories ocultos por denúncias.</p>}
        {ehArtista && painel && (
          <PerfilDeArtista
            bio={dados.perfilArtista?.bio ?? null}
            foto={conta.foto}
            fotoPropria={conta.fotoPropria}
            fotoNoPerfil={!!dados.perfilArtista?.avatar_url}
            comConta={dados.comConta}
            sobre={dados.sobre}
            identidade={dados.identidade}
            faixas={painel.faixas.map((f) => ({ id: f.faixa.id, title: f.faixa.title }))}
          />
        )}
        <PerfilDeOuvinte sonoro={sonoro} comConta={dados.comConta} />
      </div>
    </>
  );
}

export default function MinhaRadioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Tela>
      <Suspense>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}
