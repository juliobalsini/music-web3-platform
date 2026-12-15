/* eslint-disable @next/next/no-img-element -- fotos de perfil (Google ou rota própria), sem otimizador (cota). */
import { BookmarkSimpleIcon as Bookmark, EyeSlashIcon as EyeOff, FireIcon as Flame, HeadphonesIcon as Headphones, PlaylistIcon as ListMusic, PencilSimpleIcon as Pencil, PlayIcon as Play, PlusIcon as Plus, UserCircleIcon as UserRound } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Suspense } from "react";

import { AbasPerfil } from "@/components/abas-perfil";
import { Capa } from "@/components/capa";
import { MenuEnvio } from "@/components/envios";
import { TrilhaArtista } from "@/components/trilha-artista";
import { ConviteVisitante } from "@/components/convite-visitante";
import { AneisKpi, AnelProgresso, ChipStatus, ColunasPorDia, EstadoVazio, GraficoCircular, LinhaEstatistica } from "@/components/ds";
import { Ajuda } from "@/components/ds/interativos";
import { PerfilDeArtista, PerfilDeOuvinte } from "@/components/perfil-identidades";
import { botao, linha, Mensagem, Tela } from "@/components/ui";
import { passosDaTrilha, type Passo } from "@/lib/artista/trilha";
import { contagem } from "@/lib/envios/rules";
import { listenConfig } from "@/lib/listen/config";
import { acoesMinhaRadio } from "@/lib/menu";
import { ABAS_PERFIL, escutasDaPlaylist, lerAba } from "@/lib/perfil/abas";
import { carregarDadosPerfil, dadosDemo, perfilDemoAtivo, type DadosPerfil } from "@/lib/perfil/dados";
import { resumirMinhaRadio } from "@/lib/radio/minha";
import { descobertasDaSemana, diasSeguidos, escutasProprias, fatiasDeGeneros, minutosPorDia, perfilSonoro } from "@/lib/radio/perfil";
import { kpisArtista, kpisOuvinte } from "@/lib/radio/kpis";
import { carregarRadio } from "@/lib/radio/queries";
import { rotuloGenero } from "@/lib/radio/generos";
import { resumoSemana } from "@/lib/radio/rules";
import { CriarDestaque } from "@/components/criar-destaque";
import { DestaquesDoDono } from "@/components/destaques-do-dono";
import { LinhaStories } from "@/components/faixa-stories";
import { destaquesDoDono, type DestaqueDoDono } from "@/lib/stories/destaques-queries";
import { fotosDePerfis } from "@/lib/stories/bio-queries";
import { faixasDosStories } from "@/lib/stories/faixas";
import { type Story, idsDaPlataforma, podePublicarStory, separarArquivo } from "@/lib/stories/rules";
import { variacaoSemana } from "@/lib/tracks/rules";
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

const motivos: Record<string, string> = { listen: "Escuta" };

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
function Cabecalho({ nome, foto, selos, seguidores, seguindo }: { nome: string; foto: string | null; selos: string[]; seguidores: number; seguindo: number }) {
  return (
    <header className="flex items-center gap-4">
      <Avatar foto={foto} nome={nome} tamanho="g" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 translate="no" className="truncate text-2xl font-semibold">{nome}</h1>
        {selos.length > 0 && (
          <ul aria-label="Selos" className="flex flex-wrap gap-1.5">
            {selos.map((s) => <li key={s}><ChipStatus tom="destaque">{s}</ChipStatus></li>)}
          </ul>
        )}
        <p className="text-sm text-[var(--ds-texto-2)] tabular-nums" data-testid="seguidores">
          {contagem(seguidores, "seguidor", "seguidores")} · {seguindo.toLocaleString("pt-BR")} seguindo
        </p>
      </div>
      <Link href="/ajustes" aria-label="Editar perfil" className="foco-claro flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] hover:bg-[var(--ds-surface-2)]">
        <Pencil className="size-5" aria-hidden="true" />
      </Link>
    </header>
  );
}

/** Aba Artista: ouvintes, reproduções, faixa mais tocada, presença em playlists, 7 dias e faixas. Privada. */
function PainelDoArtista({ painel, emPlaylists, trilha }: { painel: PainelArtista; emPlaylists: number; trilha: Passo[] }) {
  const r = painel.resumo;
  const variacao = variacaoSemana(r.semana, r.semanaAnterior);
  const paraCompartilhar = r.maisTocada ?? painel.faixas[0]?.faixa ?? null;
  return (
    <>
      <TrilhaArtista passos={trilha} faixa={paraCompartilhar && { id: paraCompartilhar.id, title: paraCompartilhar.title }} />
      <section aria-label="Seus números" className="flex flex-col rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-4 py-1">
        <LinhaEstatistica rotulo="Ouvintes" valor={r.ouvintes.toLocaleString("pt-BR")} apoio="Pessoas diferentes que ouviram" />
        <LinhaEstatistica rotulo="Reproduções" valor={r.reproducoes.toLocaleString("pt-BR")} apoio="Escutas válidas, de 30 s ou mais" />
        <LinhaEstatistica rotulo="Em playlists" valor={emPlaylists.toLocaleString("pt-BR")} apoio="Playlists públicas de outras pessoas" />
        {r.maisTocada && (
          <LinhaEstatistica
            rotulo="Mais tocada"
            apoio={r.maisTocada.title}
            valor={<Link href={`/faixa/${r.maisTocada.id}`} className="underline-offset-4 hover:underline">{contagem(r.maisTocada.reproducoes, "vez", "vezes")}</Link>}
          />
        )}
      </section>

      <section aria-label="Últimos 7 dias" className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-bold">Últimos 7 dias</h2>
          <p className="text-sm text-[var(--ds-texto-2)] tabular-nums">
            {contagem(r.semana, "reprodução", "reproduções")}
            {variacao ? ` · ${variacao}` : ""}
          </p>
        </div>
        <AneisKpi rotulo="Resumo da semana" itens={kpisArtista(r)} />
        <ColunasPorDia rotulo="Reproduções por dia" dados={r.dias} />
      </section>

      {/* #385: as faixas do artista ficam aqui (sem "Meus envios"); ⋯ com editar título e apagar, só para o dono. */}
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

/** Aba sem identidade ainda: convite curto em vez de aba vazia. */
function Convite({ titulo, texto, href, acao, testId }: { titulo: string; texto: string; href: string; acao: string; testId: string }) {
  return (
    <div data-testid={testId}>
      <EstadoVazio
        titulo={titulo}
        texto={texto}
        acao={
          <Link href={href} className={botao}>
            <Plus className="size-5" aria-hidden="true" /> {acao}
          </Link>
        }
      />
    </div>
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
      <Ajuda titulo="Playlists fora do perfil">Só você vê. Abra a playlist e toque em ⋯ para republicar.</Ajuda>
    </section>
  );
}

/** Aba Playlister: publicadas (salvamentos e escutas das faixas), arquivadas e o atalho Nova playlist. */
function PainelDoPlaylister({ publicadas, arquivadas }: { publicadas: PlaylistDoPlaylister[]; arquivadas: { id: string; title: string }[] }) {
  if (publicadas.length === 0) {
    return (
      <>
        <Convite testId="convite-playlister" titulo="Monte sua primeira playlist" texto="Publique uma playlist e ganhe o selo de Playlister." href="/playlist/nova" acao="Nova playlist" />
        <PlaylistsArquivadas itens={arquivadas} />
      </>
    );
  }
  const salvos = publicadas.reduce((n, p) => n + p.salvos, 0);
  return (
    <>
      <section aria-label="Seus números de playlister" className="flex flex-col rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-4 py-1">
        <LinhaEstatistica rotulo="Publicadas" valor={publicadas.length.toLocaleString("pt-BR")} />
        <LinhaEstatistica rotulo="Salvamentos" valor={salvos.toLocaleString("pt-BR")} apoio="Pessoas que salvaram suas playlists" />
      </section>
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
        <Ajuda titulo="De onde vêm os números">
          Salvamentos contam quem guardou a playlist. Escutas somam as escutas válidas (30 s ou mais) das faixas dela em toda a radioOn.
        </Ajuda>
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
  const cfg = listenConfig();
  const inicioDoDia = new Date();
  inicioDoDia.setUTCHours(0, 0, 0, 0); // dia de pontos em UTC (igual ao banco)

  const meusStories: Story[] = dados.stories.filter((st) => !st.hidden).map((st) => ({
    id: st.id, authorId: userId, authorName: "Você", isPlatform: false, body: st.body, hasImage: false, trackId: st.track_id, clipStart: null, createdAt: st.created_at,
  }));
  // #271: 24 h no ar; os vencidos vão para o Arquivo (só o dono vê).
  const { noAr: storiesNoAr, arquivados: storiesArquivados } = separarArquivo(meusStories, agoraMs);
  // Demo (E2E): um destaque fictício para testar "Remover" sem gravar nada.
  const meusDestaques: DestaqueDoDono[] = storiesArquivados.length === 0 ? [] : demo ? [{ id: "00000000-0000-4000-8000-00000000d511", titulo: "Turnê" }] : await destaquesDoDono(userId);
  const extrato = dados.pontos;
  const escutas = dados.escutas;
  const total = extrato.reduce((s, l) => s + l.amount, 0);
  const hoje = extrato
    .filter((l) => l.reason === "listen" && new Date(l.created_at) >= inicioDoDia)
    .reduce((s, l) => s + l.amount, 0);
  const plays = new Map(radio.faixas.map((f) => [f.id, f.plays]));
  const resumo = resumirMinhaRadio(escutas, plays);
  // Estatísticas privadas da aba Ouvinte (só o dono lê as próprias escutas).
  const semana = resumoSemana(escutas, radio.faixas, agoraMs, 50);
  const topArtistas = semana.artistas.slice(0, 3);
  const generos = fatiasDeGeneros(semana.generos, (id) => rotuloGenero(id) ?? id);
  const descobertas = descobertasDaSemana(escutas, radio.faixas, agoraMs);
  const sonoro = perfilSonoro(generos, semana.escutas, descobertas);
  const sequencia = diasSeguidos(escutas, agoraMs);
  const minutosDia = minutosPorDia(escutas, agoraMs);
  const proprias = escutasProprias(escutas, radio.faixas, userId);
  const fotos = topArtistas.length > 0 ? await fotosDePerfis(topArtistas.map((a) => a.id)).catch(() => new Map<string, string>()) : new Map<string, string>();

  // Identidades: Artista = tem faixa publicada; Playlister = tem playlist publicada.
  const ehArtista = !anonimo && !!painel && painel.faixas.length > 0;
  const comFaixas = dados.playlists.filter((p) => p.faixas.length > 0);
  const publicadas = comFaixas.filter((p) => p.is_public && !p.arquivada);
  const arquivadas = dados.playlists.filter((p) => p.arquivada);
  const ehPlaylister = publicadas.length > 0;
  const resumoPl = (p: DadosPerfil["playlists"][number]) => ({ id: p.id, title: p.title, faixas: p.faixas.length, salvos: radio.salvos[p.id] ?? 0, escutas: escutasDaPlaylist(p.faixas, plays) });
  const trilha = passosDaTrilha({
    bio: dados.perfilArtista?.bio ?? null,
    foto: dados.perfilArtista?.avatar_url ?? null,
    faixas: painel?.faixas.length ?? 0,
    storiesComTrecho: dados.stories.filter((st) => !!st.track_id).length,
    emPlaylists: dados.emPlaylists,
    compartilhou: false, // fica no aparelho: o componente lê do localStorage
  });
  const publicaStory = podePublicarStory(role, userId, idsDaPlataforma(process.env.PLATFORM_STORY_IDS)).pode;
  const selos = [...(ehArtista ? ["Artista"] : []), ...(ehPlaylister ? ["Playlister"] : [])];

  const ouvinte = (
    <>
      <section aria-label="Meta de hoje" className="flex flex-col gap-3 rounded-[var(--ds-raio)] bg-[var(--ds-surface)] p-4">
        <div className="flex items-center gap-4">
          <AnelProgresso valor={cfg.dailyLimit > 0 ? hoje / cfg.dailyLimit : 0} tamanho={88} espessura={8} rotulo="Pontos de hoje">
            <span className="flex flex-col items-center leading-tight">
              <span className="text-lg">{hoje}</span>
              <span className="text-xs font-medium text-[var(--ds-texto-2)]">de {cfg.dailyLimit}</span>
            </span>
          </AnelProgresso>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="font-semibold">Meta de hoje</h2>
            <p className="text-sm text-[var(--ds-texto-2)] tabular-nums" data-testid="meta">
              {hoje} de {cfg.dailyLimit} pontos
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold tabular-nums" data-testid="sequencia">
              <Flame className="size-4 text-[var(--ds-destaque)]" aria-hidden="true" />
              {sequencia === 0 ? "Ouça hoje para começar uma sequência" : sequencia === 1 ? "1 dia ouvindo" : `${sequencia} dias seguidos ouvindo`}
            </p>
          </div>
        </div>
        {dados.erroPontos ? (
          <Mensagem>Pontos indisponíveis agora. Tente de novo em instantes.</Mensagem>
        ) : extrato.length === 0 ? (
          <p className="text-sm text-[var(--ds-texto-2)] text-pretty">Sem pontos ainda. Ouça uma faixa por 30 segundos e ganhe os primeiros.</p>
        ) : hoje >= cfg.dailyLimit ? (
          <p className="text-sm text-[var(--ds-texto-2)]">Meta batida. Os pontos voltam amanhã.</p>
        ) : null}
        {proprias > 0 && (
          <p data-testid="regra-sem-pontos" className="text-sm text-[var(--ds-texto-2)]">Faixas suas não contam pontos.</p>
        )}
      </section>

      <Ajuda titulo="Como ganhar pontos">
        Ouça 30 segundos seguidos de uma faixa de outro artista. Cada faixa pontua até 3 vezes por dia, dentro da meta diária
        de {cfg.dailyLimit} pontos. Faixas suas não contam. A meta recomeça à meia-noite (UTC).
      </Ajuda>

      <section aria-label="Seus números" className="flex flex-col rounded-[var(--ds-raio)] bg-[var(--ds-surface)] px-4 py-1">
        <LinhaEstatistica rotulo="Escutas válidas" valor={resumo.escutas.toLocaleString("pt-BR")} />
        <LinhaEstatistica rotulo="Minutos ouvidos" valor={resumo.minutos.toLocaleString("pt-BR")} />
        <LinhaEstatistica rotulo="Pontos no total" valor={total.toLocaleString("pt-BR")} />
      </section>

      <section aria-labelledby="som-da-semana" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 id="som-da-semana" className="text-lg font-bold">Seu som da semana</h2>
          {sonoro && (
            <p className="text-sm text-[var(--ds-texto-2)]" data-testid="perfil-sonoro">
              Seu perfil sonoro: <span className="font-semibold text-[var(--ds-destaque)]">{sonoro}</span>
            </p>
          )}
        </div>
        {semana.escutas === 0 && resumo.minutos === 0 && minutosDia.every((d) => d.valor === 0) ? (
          <p className="text-sm text-[var(--ds-texto-2)] text-pretty">Ouça algumas faixas e veja aqui seus gêneros, artistas e minutos da semana.</p>
        ) : (
          <>
            <AneisKpi rotulo="Resumo da semana" itens={kpisOuvinte(escutas, radio.faixas, agoraMs, (id) => rotuloGenero(id) ?? id)} />
            {generos.length > 0 && <GraficoCircular rotulo="Gêneros da semana" dados={generos} tamanho={112} />}
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-[var(--ds-texto-2)]">Artistas mais ouvidos</h3>
              <ol className="flex flex-col gap-1">
                {topArtistas.map((a) => (
                  <li key={a.id}>
                    <Link href={`/perfil/${a.id}`} className="foco-claro flex min-h-12 items-center gap-3 rounded-lg px-1 hover:bg-[var(--ds-surface)]">
                      <Avatar foto={fotos.get(a.id) ?? null} nome={a.nome} tamanho="p" />
                      <span translate="no" className="min-w-0 flex-1 truncate font-medium">{a.nome}</span>
                      <span className="shrink-0 text-sm text-[var(--ds-texto-2)] tabular-nums">{contagem(a.escutas, "escuta", "escutas")}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            {descobertas !== null && (
              <p className="text-sm text-[var(--ds-texto-2)] text-pretty" data-testid="descobertas">
                <span className="font-semibold text-[var(--ds-texto)] tabular-nums">Descobertas: {descobertas}%</span> da sua escuta foi em artistas novos para você.
              </p>
            )}
          </>
        )}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-[var(--ds-texto-2)]">Minutos por dia</h3>
          <ColunasPorDia rotulo="Minutos ouvidos por dia" dados={minutosDia} />
        </div>
      </section>

      {extrato.length === 0 && (
        <Link href="/" className={botao}>
          <Play className="size-5" aria-hidden="true" /> Ouvir agora
        </Link>
      )}

      {anonimo && <ConviteVisitante compacto />}

      {!anonimo && acoesMinhaRadio(role).filter((a) => a.icone === "perfil").map(({ href, label }) => (
        <Link key={href} href={href} className={botao}>
          <UserRound className="size-5" aria-hidden="true" /> {label}
        </Link>
      ))}

      {!anonimo && (
        <section aria-label="Meus stories" className="flex flex-col gap-2">
          <SecaoTitulo titulo="Meus stories" href={publicaStory ? "/stories/novo" : "/onboarding"} rotulo={publicaStory ? "Novo story" : "Escolher perfil para publicar"} />
          {dados.stories.length === 0 ? (
            <p className="text-[var(--ds-texto-2)] text-pretty">{publicaStory ? "Nenhum story ainda. Toque em + para publicar o primeiro." : "Artistas e playlisters publicam stories. Escolha um perfil para começar."}</p>
          ) : (
            <>
              {storiesNoAr.length > 0 ? (
                <LinhaStories modo="autor" titulo="" rotulo="Stories no ar" bios={[]} postados={storiesNoAr} seguidos={[]} faixas={faixasDosStories(radio.faixas, storiesNoAr)} agora={agoraMs} />
              ) : (
                <p className="text-[var(--ds-texto-2)] text-pretty">Nenhum story no ar agora.</p>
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
              <Ajuda titulo="Quanto tempo o story fica no ar">Cada story fica 24 horas no ar. Depois fica em Anteriores, que só você vê. Para mantê-lo no seu perfil, ponha num destaque.</Ajuda>
              {dados.stories.some((st) => st.hidden) && <p className="text-sm text-[var(--ds-texto-2)]">Há stories ocultos por denúncias.</p>}
            </>
          )}
        </section>
      )}

      {extrato.length > 0 && (
        <section aria-label="Últimos pontos" className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Últimos pontos</h2>
          <ul className="flex flex-col gap-2">
            {extrato.slice(0, 5).map((l) => (
              <li key={l.id} className={linha}>
                <span className="flex flex-col">
                  <span>{motivos[l.reason] ?? l.reason}</span>
                  <time dateTime={l.created_at} className="text-sm text-[var(--ds-texto-2)]">
                    {new Date(l.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </time>
                </span>
                <span className="font-semibold text-brand tabular-nums">+{l.amount}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PerfilDeOuvinte sonoro={sonoro} comConta={dados.comConta} />
    </>
  );

  // Visitante anônimo: só a aba Ouvinte (sem conta não há identidade de artista nem playlister).
  if (anonimo || !conta) {
    return (
      <>
        <h1 className="text-2xl font-semibold text-balance">Perfil</h1>
        <div className="flex flex-col gap-6">{ouvinte}</div>
      </>
    );
  }

  const artista = ehArtista && painel ? (
    <>
      <PainelDoArtista painel={painel} emPlaylists={dados.emPlaylists} trilha={trilha} />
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
    </>
  ) : role === "artist" && painel === null ? (
    <Mensagem>Suas faixas estão indisponíveis agora. Tente de novo em instantes.</Mensagem>
  ) : (
    <Convite testId="convite-artista" titulo="Envie sua primeira música" texto="Com uma faixa publicada, seu perfil de artista abre aqui." href="/enviar" acao="Enviar música" />
  );

  return (
    <>
      <Cabecalho nome={conta.nome} foto={conta.foto} selos={selos} seguidores={dados.seguidores} seguindo={dados.seguindo} />
      <AbasPerfil
        abas={ABAS_PERFIL}
        inicial={pedida ?? "ouvinte"}
        pedida={pedida !== null}
        lembrar
        paineis={{
          ouvinte,
          artista,
          playlister: <PainelDoPlaylister publicadas={publicadas.map(resumoPl)} arquivadas={arquivadas.map((p) => ({ id: p.id, title: p.title }))} />,
        }}
      />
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
