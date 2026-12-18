/* eslint-disable @next/next/no-img-element -- fotos de perfil (Google ou rota própria), sem otimizador (cota). */
import { PencilSimpleIcon as Pencil } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { AbasPerfil } from "@/components/abas-perfil";
import { ConviteVisitante } from "@/components/convite-visitante";
import { AneisKpi, ColunasPorDia, GraficoCircular } from "@/components/ds";
import { BarraOrigem, Bloco, CapasComNumero, Destaque, Numero, Numeros } from "@/components/painel-dono";
import { EXTRAS_VAZIOS, numerosExtras, numerosExtrasDemo } from "@/lib/perfil/numeros-queries";
import { LinhaPessoas } from "@/components/perfil-linhas";
import { PerfilDeOuvinte } from "@/components/perfil-identidades";
import { Mensagem, Tela } from "@/components/ui";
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
import { perfisResumidos } from "@/lib/stories/bio-queries";

export const metadata = { title: "Perfil · radioOn" };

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
        <h1 translate="no" className="truncate text-2xl font-semibold">Seus números</h1>
        <p className="truncate text-sm text-[var(--ds-texto-2)]">{nome}</p>
        <SelosPapel papeis={papeis} />
        <p className="text-sm text-[var(--ds-texto-2)] tabular-nums" data-testid="seguidores">
          {contagem(seguidores, "seguidor", "seguidores")} · {seguindo.toLocaleString("pt-BR")} seguindo
        </p>
      </div>
      <Link href={`/perfil/${id}`} aria-label="Ver seu perfil" data-testid="ver-perfil" className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]">
        <Pencil className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}

/** Período dos números do ouvinte: 7 ou 30 dias (link, sem estado no cliente). */
function SeletorPeriodo({ dias, aba }: { dias: 7 | 30; aba: string | null }) {
  const href = (d: number) => `/minha-radio?${aba ? `aba=${aba}&` : ""}dias=${d}`;
  return (
    <nav aria-label="Período" data-testid="seletor-periodo" className="flex w-fit gap-1 rounded-full bg-[var(--ds-surface)] p-1 text-sm">
      {([7, 30] as const).map((d) => (
        <Link key={d} href={href(d)} replace scroll={false} aria-current={dias === d ? "true" : undefined} className={`foco-claro flex min-h-11 items-center rounded-full px-4 font-medium ${dias === d ? "bg-[var(--ds-destaque)] text-[var(--ds-on-destaque,#00112A)]" : "text-[var(--ds-texto-2)]"}`}>
          {d} dias
        </Link>
      ))}
    </nav>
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
  const sp = await searchParams;
  const pedida = lerAba(sp.aba);
  const dias = sp.dias === "30" ? 30 : 7;

  const escutas = dados.escutas;
  const plays = new Map(radio.faixas.map((f) => [f.id, f.plays]));
  const faixaPorId = new Map(radio.faixas.map((f) => [f.id, f]));
  const artistaDe = new Map(radio.faixas.map((f) => [f.id, f.artistId]));
  // Estatísticas privadas (só o dono lê as próprias escutas).
  const semana = resumoSemana(escutas, radio.faixas, agoraMs, 50, dias);
  const generos = fatiasDeGeneros(semana.generos, (id) => rotuloGenero(id) ?? id);
  const descobertas = descobertasDaSemana(escutas, radio.faixas, agoraMs);
  const sonoro = perfilSonoro(generos, semana.escutas, descobertas);
  const sequencia = diasSeguidos(escutas, agoraMs);
  const minutosDia = minutosPorDia(escutas, agoraMs, dias);
  const numerosSemana = semanaDoOuvinte(escutas, agoraMs, dias);
  const topArtistas = porcentagens(semana.artistas.slice(0, 5).map((a) => ({ ...a, valor: a.escutas })));
  const faixasSemana = faixasDaSemana(escutas, new Set(faixaPorId.keys()), agoraMs, 8, dias);

  // Identidades: Artista = tem faixa publicada; Playlister = tem playlist publicada.
  const ehArtista = !anonimo && !!painel && painel.faixas.length > 0;
  const comFaixas = dados.playlists.filter((p) => p.faixas.length > 0);
  const publicadas = comFaixas.filter((p) => p.is_public && !p.arquivada);
  const ehPlaylister = publicadas.length > 0;
  const resumoPl = (p: DadosPerfil["playlists"][number]) => ({ id: p.id, title: p.title, faixas: p.faixas.length, salvos: radio.salvos[p.id] ?? 0, escutas: escutasDaPlaylist(p.faixas, plays) });
  const minhasPlaylists = publicadas.map(resumoPl);
  // #398: todo mundo é Ouvinte; Artista e Playlister são conquistas (faixa publicada, playlist pública) ou o papel salvo.
  const papeis = derivarPapeis({ role, faixasPublicadas: ehArtista ? 1 : 0, playlistsPublicas: ehPlaylister ? 1 : 0 });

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
      <SeletorPeriodo dias={dias} aba={pedida} />
      {(numerosSemana.minutos > 0 || sequencia > 0) && (
        <Numeros>
          {numerosSemana.minutos > 0 && <Numero valor={textoHoras(numerosSemana.minutos)} rotulo={dias === 30 ? "ouvidas em 30 dias" : "ouvidas na semana"} variacao={numerosSemana.variacao} testId="horas-semana" />}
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
        titulo={dias === 30 ? "Faixas dos 30 dias" : "Faixas da semana"}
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
