/* eslint-disable @next/next/no-img-element -- foto de perfil (Google ou rota própria), sem otimizador (cota). */
import { ChartBarIcon as Numeros, SealCheckIcon as BadgeCheck, PlaylistIcon as ListMusic, LockSimpleIcon as Lock } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GestaoDoDono } from "@/components/gestao-do-dono";
import { BotaoCompartilhar } from "@/components/botao-compartilhar";
import { BotaoSeguir } from "@/components/botao-seguir";
import { BotaoTocarArtista } from "@/components/botao-tocar-artista";
import { TopoArtista } from "@/components/topo-artista";
import { CapaArte } from "@/components/capa";
import { SelosPapel } from "@/components/selos-papel";
import { ChipStatus } from "@/components/ds";
import { ListaFaixas } from "@/components/lista-faixas";
import { PlaylistsDaSemana } from "@/components/secoes-radio";
import { RegistrarVisita } from "@/components/registrar-visita";
import { Tela } from "@/components/ui";
import { derivarPapeis } from "@/lib/identidade/papeis";
import { presencaEmPlaylists } from "@/lib/playlists/queries";
import { isUuid, textoPresenca } from "@/lib/playlists/rules";
import Link from "next/link";

import { curadoresAtivos, curadorOficial, IDS_OFICIAIS, selecoesDoCurador } from "@/lib/radio/curadores";
import { PLATAFORMA_ID, selecaoRadioOn, type Selecao } from "@/lib/radio/home";
import { metaCompartilhavel } from "@/lib/compartilhar/meta";
import { imagemOg } from "@/lib/compartilhar/og-servidor";
import { CartaoOgDono } from "@/components/cartao-og-dono";
import { carregarRadio } from "@/lib/radio/queries";
import { IdentidadeArtista } from "@/components/identidade-artista";
import { OucaPrimeiro } from "@/components/ouca-primeiro";
import { SobreArtista } from "@/components/sobre-artista";
import { faixaOucaPrimeiro, generosDoArtista, IDENTIDADE_VAZIA, lancamentos, ligarReferencias, playlistsDoPerfil, populares } from "@/lib/perfil/identidade";
import { localDe } from "@/lib/perfil/sobre";
import { textoOuvintes } from "@/lib/perfil/ouvintes";
import { ouvintesDoMes } from "@/lib/perfil/ouvintes-queries";
import { bioDePerfil, capaDePerfil, identidadeDePerfil, linksDePerfil, perfisResumidos, sobreDePerfil } from "@/lib/stories/bio-queries";
import { LinhaDestaques, LinhaStories } from "@/components/faixa-stories";
import { carregarDestaques } from "@/lib/stories/destaques-queries";
import { faixasDosStories as mapaFaixas } from "@/lib/stories/faixas";
import { carregarStories } from "@/lib/stories/queries";
import { ativo } from "@/lib/stories/rules";
import { podeSeguir } from "@/lib/seguir/rules";
import { ladoPublico } from "@/lib/preferencias/conta";
import { artistasDasPlaylists, artistasPreferidos, filaDoTocar, maisTocadas, textoEscutasGeradas, type PessoaLinha } from "@/lib/perfil/publico";
import { escutasDaPlaylist } from "@/lib/perfil/abas";
import { ladoPublicoV2 } from "@/lib/perfil/publico-queries";
import { PERFIS_DEMO } from "@/lib/radio/demo";
import { CarrosselFaixas } from "@/components/carrossel-faixas";
import { LinhaPessoas } from "@/components/perfil-linhas";
import { rotuloGenero } from "@/lib/radio/generos";
import { getSessionRole } from "@/lib/session";
import { caminhoFotoPerfil } from "@/lib/perfil/foto";
import { BioNoLugar, CapaNoLugar, BotaoEditarPerfil, CampoNoLugar, EdicaoPerfil, FaltasNoPerfil, FotoNoLugar, LinksNoLugar, SoNaEdicao, SobreEMoodsNoLugar, TrocarOucaPrimeiro } from "@/components/perfil-edicao";
import { ID_DEMO_PERFIL, perfilDemoAtivo } from "@/lib/perfil/dados";
import { textoLocal } from "@/lib/perfil/edicao";
import { MAX_LOCAL } from "@/lib/perfil/sobre";

/** O usuário (com conta) segue este perfil? Visitante/anônimo: false (o botão leva ao login). */
async function seguindoPerfil(id: string): Promise<{ mostrar: boolean; seguindo: boolean; eu: string | null }> {
  const sessao = await getSessionRole().catch(() => null);
  // E2E (fora de produção): o cookie do perfil de demonstração faz da Lia Norte a dona (lib/perfil/dados.ts).
  const eu = sessao?.userId ?? ((await perfilDemoAtivo()) ? ID_DEMO_PERFIL : null);
  if (!podeSeguir(eu, id, IDS_OFICIAIS)) return { mostrar: false, seguindo: false, eu };
  if (!sessao) return { mostrar: true, seguindo: false, eu };
  const { data } = await sessao.supabase.from("follows").select("followed_id").eq("follower_id", sessao.userId).eq("followed_id", id).maybeSingle();
  return { mostrar: true, seguindo: !!data, eu };
}

export async function generateMetadata({ params }: Pick<PageProps<"/perfil/[id]">, "params">): Promise<Metadata> {
  const { id } = await params;
  const base: Metadata = { title: "Perfil · radioOn" };
  if (!isUuid(id)) return base;
  const oficial = curadorOficial(id);
  const [radio, og, lado] = oficial ? [null, undefined, null] : await Promise.all([carregarRadio(), imagemOg("perfil", id), ladoPublico(id)]);
  // Perfil público desligado: a prévia volta à imagem da marca (sem foto nem gêneros).
  const imagem = lado?.publico ? og : undefined;
  const nome = oficial?.nome ?? radio?.faixas.find((f) => f.artistId === id)?.artistName ?? radio?.todasPlaylists.find((p) => p.curatorId === id)?.curator;
  return nome ? metaCompartilhavel({ titulo: nome, caminho: `/perfil/${id}`, tipo: "profile", imagem }) : base;
}

/** Lista das playlists da Seleção radioOn (virtuais, recalculadas a cada leitura). */
function ListaSelecao({ lista, titulo }: { lista: Selecao[]; titulo: string }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{titulo}</h2>
      <ul className="flex flex-col gap-2">
        {lista.map((s) => (
          <li key={s.id}>
            <Link href={`/playlist/${s.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-lg bg-tinta/10 px-4 py-2 hover:bg-tinta/15">
              <span className="truncate font-semibold">{s.title}</span>
              <span className="shrink-0 text-sm text-tinta/70 tabular-nums">{s.faixas.length} {s.faixas.length === 1 ? "faixa" : "faixas"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Curador oficial (virtual, criado pela conta radioOn): nome, selo, frase e as playlists da Seleção que assina. */
async function PerfilCurador({ id }: { id: string }) {
  const curador = curadorOficial(id);
  if (!curador) notFound();
  const radio = await carregarRadio();
  const lista = selecoesDoCurador(selecaoRadioOn(radio.faixas, new Date().getTime()), id);
  // Sem playlist no momento (gênero ainda sem faixas suficientes): nada de perfil vazio.
  if (lista.length === 0) notFound();
  return (
    <>
      <RegistrarVisita tipo="perfil" id={id} titulo={curador.nome} sub="Playlister oficial" />
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-2xl font-bold text-sobre-destaque">
          {curador.nome.split(" ").at(-1)?.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold">{curador.nome}</h1>
          <p data-testid="selo-curador-oficial" className="flex items-center gap-1 text-sm font-semibold text-brand">
            <BadgeCheck aria-hidden="true" className="size-4" /> Playlister oficial
          </p>
          <p className="text-sm text-tinta/70">{curador.bio}</p>
        </div>
      </div>
      <ListaSelecao titulo="Playlists" lista={lista} />
      <p className="text-sm text-tinta/70">
        Da equipe <Link href={`/perfil/${PLATAFORMA_ID}`} className="font-semibold text-brand underline-offset-2 hover:underline">radioOn</Link>
      </p>
    </>
  );
}

/** No perfil radioOn: a Seleção e os curadores oficiais criados por ele. */
function OficialSelecao({ lista }: { lista: Selecao[] }) {
  const curadores = curadoresAtivos(lista);
  return (
    <>
      <ListaSelecao titulo="Seleção radioOn" lista={lista} />
      {curadores.length > 0 && (
        <section aria-label="Playlisters oficiais" className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Playlisters oficiais</h2>
          <ul className="flex flex-col gap-2">
            {curadores.map((c) => (
              <li key={c.id}>
                <Link href={`/perfil/${c.id}`} className="flex min-h-12 items-center gap-2 rounded-lg bg-tinta/10 px-4 py-2 font-semibold hover:bg-tinta/15">
                  <BadgeCheck aria-hidden="true" className="size-4 shrink-0 text-brand" />
                  <span className="truncate">{c.nome}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Ids dos perfis de demonstração (lib/radio/demo.ts): o nome vem do catálogo demo, sem banco. */
const ehIdDemo = (id: string) => id.startsWith("00000000-0000-4000-8000-");

/**
 * Perfil público v2 (#405, #428): topo, frase, Seguir/Tocar/Compartilhar, ícones das redes e uma página corrida (sem
 * abas) com o que a pessoa oferece e o que curte, em linhas de fotos e capas. Seção sem dado some.
 */
async function Conteudo({ params }: { params: PageProps<"/perfil/[id]">["params"] }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  if (curadorOficial(id)) return <PerfilCurador id={id} />;
  const [radio, todosStories, seguir, lado, presenca, resumo, destaques] = await Promise.all([
    carregarRadio(),
    carregarStories().catch(() => []),
    seguindoPerfil(id),
    ladoPublico(id),
    presencaEmPlaylists(id),
    perfisResumidos([id]).catch(() => new Map<string, { nome: string; foto: string | null }>()),
    carregarDestaques(id),
  ]);
  const publico = lado.publico;
  const agora = new Date().getTime();
  // Só os stories no ar (24 h); os vencidos ficam no Arquivo do dono (Minha rádio), #271.
  const stories = todosStories.filter((s) => s.authorId === id && ativo(s.createdAt, agora));
  const faixas = radio.faixas.filter((f) => f.artistId === id);
  // Vitrine: as mais ouvidas do mês primeiro (radio.playlists já vem ranqueada no servidor).
  const playlists = radio.playlists.filter((p) => p.curatorId === id);
  const criador = faixas.length > 0 || playlists.length > 0 || stories.length > 0;
  // Só ouvinte (#405): o perfil existe se houver conta; o conteúdo decide mais abaixo.
  if (!criador && !resumo.has(id) && !(id in PERFIS_DEMO)) notFound();
  const nome = faixas[0]?.artistName ?? playlists[0]?.curator ?? stories[0]?.authorName ?? resumo.get(id)?.nome ?? "Perfil";
  const plays = faixas.reduce((n, f) => n + f.plays, 0);
  const seguidores = radio.seguidores[id] ?? 0;
  // Configurações › Perfil público desligado: quem visita vê só o nome (o dono vê tudo). As faixas e playlists
  // publicadas seguem tocando no resto da radioOn.
  if (!publico && seguir.eu !== id) {
    if (!criador) notFound();
    return (
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-tinta/10 text-tinta/70">
          <Lock className="size-7" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold">{nome}</h1>
          <p data-testid="perfil-privado" className="text-sm text-tinta/70">Perfil privado</p>
        </div>
      </div>
    );
  }
  const playlistsVisiveis = playlistsDoPerfil(playlists);
  const oficial = id === PLATAFORMA_ID;
  const [bio, capa, sobre, identidade, ouvintes, v2] = await Promise.all([
    bioDePerfil(id).catch(() => null),
    oficial ? null : capaDePerfil(id),
    sobreDePerfil(id),
    faixas.length > 0 ? identidadeDePerfil(id) : IDENTIDADE_VAZIA,
    faixas.length > 0 && !oficial ? ouvintesDoMes(id, faixas.map((f) => f.id)) : null,
    oficial ? null : ladoPublicoV2(id, radio, { trackIds: faixas.map((f) => f.id), playlistIds: playlistsVisiveis.map((p) => p.id) }),
  ]);
  // Ordem do artista (#323): Identidade → Ouça primeiro → Destaques → Populares → Lançamentos → Playlists → Sobre.
  const primeira = faixaOucaPrimeiro(faixas, identidade.oucaPrimeiro);
  const fora = primeira?.id ?? null;
  const muitas = faixas.length > 6;
  const listaPopulares = muitas ? populares(faixas, fora) : faixas.filter((f) => f.id !== fora);
  const listaLancamentos = muitas ? lancamentos(faixas, fora).filter((f) => !listaPopulares.includes(f)) : [];
  const artistasDaRadio = [...new Map(radio.faixas.map((f) => [f.artistId, { id: f.artistId, nome: f.artistName }])).values()];
  // Playlists públicas de outras pessoas com faixas do artista (#274), na ordem da vitrine.
  const idsComArtista = new Set(presenca.ids);
  const playlistsComArtista = radio.todasPlaylists.filter((p) => idsComArtista.has(p.id) && p.curatorId !== id).slice(0, 10);

  // Linhas do v2 (#405): ids → pessoas (nome e foto) e faixas do catálogo.
  const artistaDe = new Map(radio.faixas.map((f) => [f.id, f.artistId]));
  const faixaPorId = new Map(radio.faixas.map((f) => [f.id, f]));
  const ouvinteOn = !!v2?.ouvintePublico;
  const idsPreferidos = v2 ? artistasPreferidos(v2.escutas, artistaDe, id) : [];
  const top = v2 ? maisTocadas(v2.escutas, new Set(faixaPorId.keys())).map((t) => faixaPorId.get(t)!) : [];
  const idsSeguindo = v2?.seguindo.filter((s) => s !== id) ?? [];
  const idsArtistasCurte = v2 ? artistasDasPlaylists(v2.faixasDasPlaylists, artistaDe, id) : [];
  const salvas = v2 ? v2.salvas.map((s) => radio.todasPlaylists.find((p) => p.id === s)).filter((p): p is NonNullable<typeof p> => !!p && p.curatorId !== id).slice(0, 10) : [];
  const nomesRadio: Record<string, string> = {};
  for (const f of radio.faixas) if (ehIdDemo(f.artistId)) nomesRadio[f.artistId] = f.artistName;
  for (const p of radio.todasPlaylists) if (ehIdDemo(p.curatorId) && p.curator) nomesRadio[p.curatorId] ??= p.curator;
  const todosIds = [...new Set([...idsPreferidos, ...idsSeguindo, ...(v2?.fas ?? []), ...idsArtistasCurte])];
  const pessoas = todosIds.length > 0 ? await perfisResumidos(todosIds, nomesRadio).catch(() => new Map<string, { nome: string; foto: string | null }>()) : new Map<string, { nome: string; foto: string | null }>();
  const linha = (ids: string[]): PessoaLinha[] => ids.flatMap((p) => { const r = pessoas.get(p); return r ? [{ id: p, ...r }] : []; });
  const preferidos = linha(idsPreferidos);
  const seguindoPessoas = linha(idsSeguindo);
  const fas = linha(v2?.fas ?? []);
  const artistasCurte = linha(idsArtistasCurte);
  const gostos = ouvinteOn ? lado.gostos : [];

  // Ouvinte sem nenhuma linha: nada de perfil vazio (o dono vê o próprio para editar, #405).
  const temOuvinte = preferidos.length + top.length + (ouvinteOn ? seguindoPessoas.length : 0) + gostos.length > 0;
  const dono = seguir.eu === id && !oficial;
  if (!criador && !temOuvinte && !dono) notFound();
  const foto = resumo.get(id)?.foto ?? PERFIS_DEMO[id]?.foto ?? null;
  // Topo de ponta a ponta para todo artista (#274); sem foto, a capa automática do nome faz o fundo.
  const comHero = faixas.length > 0 && !oficial;
  // #428: Tocar toca o perfil (artista: as faixas; só playlister: a playlist em alta; só ouvinte: as mais ouvidas).
  const filaArtista = comHero ? [...new Set([...(primeira ? [primeira] : []), ...listaPopulares, ...listaLancamentos, ...faixas])] : [];
  const playsPorFaixa = new Map(radio.faixas.map((f) => [f.id, f.plays]));
  const faixasDasPl = playlistsVisiveis.map((p, i) => {
    const doBanco = v2?.faixasDasPlaylists[i] ?? [];
    return doBanco.length > 0 ? doBanco : (p.mosaico ?? (p.capa ? [p.capa] : [])).map((m) => m.id);
  });
  const pls = faixasDasPl.map((faixasPl) => ({ faixas: faixasPl, escutas: escutasDaPlaylist(faixasPl, playsPorFaixa) }));
  const filaTocar = oficial ? [] : filaDoTocar({ artista: filaArtista, playlists: pls, ouvidas: top, porId: faixaPorId });
  // Prova social do playlister (#428): mesma conta da aba Playlister de Seus números.
  const escutasGeradas = oficial ? null : textoEscutasGeradas(pls.reduce((n, p) => n + p.escutas, 0));
  const links = oficial ? [] : await linksDePerfil(id, sobre);
  const corpo = (
    <>
      <RegistrarVisita tipo="perfil" id={id} titulo={nome} sub={oficial ? "Perfil oficial" : "Perfil"} />
      {/* O dono no próprio perfil mantém em dia o cartão player (og:image), sem nada na tela (#341). */}
      {publico && seguir.eu === id && !oficial && (faixas.length > 0 || playlistsVisiveis.length > 0) && <CartaoOgDono alvo="perfil" id={id} />}
      {comHero && (
        <TopoArtista nome={nome} className="relative -mx-6 -mt-10 aspect-[4/3] max-h-[60vh] w-[calc(100%+3rem)] overflow-hidden bg-[var(--ds-surface-2)] sm:mx-0 sm:mt-0 sm:w-full sm:rounded-2xl">
          {capa || foto ? <img src={capa ?? foto ?? ""} alt="" referrerPolicy="no-referrer" className="size-full object-cover" /> : <CapaArte title={nome} cobrir className="size-full" />}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <CapaNoLugar temCapa={!!capa} />
          <FotoNoLugar />
          <h1 translate="no" className="absolute inset-x-4 bottom-4 text-balance text-3xl font-bold text-white drop-shadow">
            <CampoNoLugar campo="nome" rotulo="Nome" vazio="Seu nome" max={80} sobreFoto className="text-2xl">{nome}</CampoNoLugar>
          </h1>
        </TopoArtista>
      )}
      {!comHero && !oficial && capa && (
        <div className="relative -mx-6 -mt-10 aspect-video overflow-hidden bg-[var(--ds-surface-2)] sm:mx-0 sm:mt-0 sm:rounded-2xl" data-testid="capa-perfil">
          <img src={capa} alt="" className="size-full object-cover" />
          <CapaNoLugar temCapa />
        </div>
      )}
      {!comHero && !oficial && !capa && dono && criador && <CapaNoLugar temCapa={false} emLinha />}
      <div className="flex items-center gap-4">
        {comHero ? null : (
          <div className="relative shrink-0">
            {foto ? (
              <img src={foto} alt="" width={64} height={64} referrerPolicy="no-referrer" className="size-16 rounded-full bg-[var(--ds-surface-2)] object-cover" />
            ) : (
              <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-2xl font-bold text-sobre-destaque">
                {nome.charAt(0).toUpperCase()}
              </span>
            )}
            <FotoNoLugar />
          </div>
        )}
        <div className="min-w-0">
          {!comHero && (
            <h1 translate="no" className="truncate text-2xl font-semibold">
              <CampoNoLugar campo="nome" rotulo="Nome" vazio="Seu nome" max={80}>{nome}</CampoNoLugar>
            </h1>
          )}
          <CampoNoLugar campo="local" rotulo="Cidade e país" vazio="Cidade, país" max={MAX_LOCAL * 2 + 2} className="my-1 text-sm" />
          {oficial && <p className="text-sm font-semibold text-brand">Perfil oficial</p>}
          {!oficial && (faixas.length > 0 || playlistsVisiveis.length > 0) && (
            // #398: selos das conquistas visíveis ao público (Ouvinte é a base e não aparece aqui).
            <SelosPapel className="my-1 flex flex-wrap gap-1.5" papeis={derivarPapeis({ role: null, faixasPublicadas: faixas.length, playlistsPublicas: playlistsVisiveis.length }).filter((p) => p !== "ouvinte")} />
          )}
          <p className="text-sm text-tinta/70 tabular-nums">
            <span data-testid="seguidores">{seguidores.toLocaleString("pt-BR")} {seguidores === 1 ? "seguidor" : "seguidores"}</span>
            {!!ouvintes && <span data-testid="ouvintes-mes"> · {textoOuvintes(ouvintes)}</span>}
            {escutasGeradas && <span data-testid="escutas-geradas"> · {escutasGeradas}</span>}
          </p>
          {(faixas.length > 0 || playlistsVisiveis.length > 0) && (
            <p className="text-sm text-tinta/70">
              {[faixas.length > 0 && `${faixas.length} ${faixas.length === 1 ? "faixa" : "faixas"}`, faixas.length > 0 && `${plays} escutas`, playlistsVisiveis.length > 0 && `${playlistsVisiveis.length} ${playlistsVisiveis.length === 1 ? "playlist" : "playlists"}`].filter(Boolean).join(" · ")}
            </p>
          )}
          {faixas.length > 0 && presenca.total > 0 && (
            <p data-testid="presenca-playlists" className="mt-1">
              <ChipStatus tom="destaque" icone={<ListMusic aria-hidden="true" className="size-3.5" />}>
                {seguir.eu === id ? textoPresenca(presenca.total, faixas.length) : `Em ${presenca.total} ${presenca.total === 1 ? "playlist" : "playlists"}`}
              </ChipStatus>
            </p>
          )}
        </div>
      </div>
      <BioNoLugar>
        {bio && <p data-testid="bio-publica" className="text-pretty text-lg leading-snug text-[var(--ds-texto)]">{bio}</p>}
      </BioNoLugar>
      {/* #405: Seguir (destaque), Tocar e Compartilhar logo abaixo da frase; os ícones das redes em seguida. */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {seguir.mostrar && <BotaoSeguir id={id} seguindo={seguir.seguindo} />}
          <BotaoTocarArtista faixas={filaTocar} nome={nome} />
          <BotaoCompartilhar caminho={`/perfil/${id}`} texto={`${nome} na radioOn`} rotulo="Compartilhar perfil" />
          <BotaoEditarPerfil />
          {dono && (
            <Link href="/minha-radio" data-testid="seus-numeros" className="foco-claro flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[var(--ds-texto-2)] hover:bg-[var(--ds-surface)]">
              <Numeros aria-hidden="true" className="size-4" /> Seus números
            </Link>
          )}
        </div>
        <FaltasNoPerfil />
        <LinksNoLugar links={links} />
        <SobreEMoodsNoLugar />
      </div>
      {/* #428: página corrida, sem abas: Faixas → Playlists → Destaques → Fãs → O que curte → Seguindo. Seção vazia não aparece. */}
      {faixas.length > 0 && (
        <>
          <IdentidadeArtista
            frase={null}
            generos={generosDoArtista(faixas)}
            moods={identidade.moods}
            soaComo={ligarReferencias(identidade.soaComo, artistasDaRadio, id)}
            local={localDe(sobre)}
          />
          {primeira && <OucaPrimeiro faixa={primeira} fila={[primeira, ...faixas.filter((f) => f.id !== primeira.id)]} />}
          <TrocarOucaPrimeiro faixas={faixas.map((f) => ({ id: f.id, title: f.title }))} atual={primeira?.id ?? null} />
          {listaPopulares.length > 0 && (
            <section aria-label={muitas ? "Populares" : "Faixas do artista"} className="flex flex-col gap-1">
              <h2 className="text-lg font-bold">{muitas ? "Populares" : "Faixas"}</h2>
              <ListaFaixas rotulo={muitas ? "Populares" : "Faixas do artista"} faixas={listaPopulares} numerar={muitas} />
            </section>
          )}
          {listaLancamentos.length > 0 && (
            <section aria-label="Lançamentos" className="flex flex-col gap-1">
              <h2 className="text-lg font-bold">Lançamentos</h2>
              <ListaFaixas rotulo="Lançamentos" faixas={listaLancamentos} />
            </section>
          )}
        </>
      )}
      <PlaylistsDaSemana titulo="Playlists" lista={playlistsVisiveis} />
      <LinhaDestaques destaques={destaques} faixas={mapaFaixas(radio.faixas, destaques.flatMap((d) => d.stories))} agora={agora} />
      <LinhaPessoas titulo="Fãs" pessoas={fas} testId="fas" />
      <PlaylistsDaSemana titulo="Playlists com o artista" lista={playlistsComArtista} />
      <LinhaPessoas titulo="Artistas preferidos" pessoas={preferidos} testId="artistas-preferidos" />
      <CarrosselFaixas titulo="Mais tocadas" faixas={top} numerar testId="mais-tocadas" />
      <LinhaPessoas titulo="Artistas que curte" pessoas={artistasCurte} testId="artistas-que-curte" />
      <PlaylistsDaSemana titulo="Playlists que curte" lista={salvas} />
      {gostos.length > 0 && (
        <section aria-label="Gêneros preferidos" className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Gêneros</h2>
          <ul className="flex flex-wrap gap-2" data-testid="gostos-publicos">
            {gostos.map((g) => <li key={g}><ChipStatus>{rotuloGenero(g) ?? g}</ChipStatus></li>)}
          </ul>
        </section>
      )}
      <LinhaPessoas titulo="Seguindo" pessoas={seguindoPessoas} testId="seguindo" />
      {faixas.length > 0 && <SobreArtista sobre={sobre} localNoTopo semRedes />}
      {dono && (
        <SoNaEdicao>
          <GestaoDoDono />
        </SoNaEdicao>
      )}
      {oficial && <OficialSelecao lista={selecaoRadioOn(radio.faixas, agora)} />}
      {stories.length > 0 && faixas.length === 0 && <LinhaStories modo="autor" titulo="Stories" bios={[]} postados={stories} seguidos={[]} faixas={mapaFaixas(radio.faixas, stories)} agora={agora} />}
    </>
  );
  if (!dono) return corpo;
  return (
    <EdicaoPerfil
      inicial={{
        nome,
        local: textoLocal(sobre.cidade, sobre.pais),
        frase: bio ?? "",
        sobre: sobre.sobre ?? "",
        moods: identidade.moods,
        links,
        foto: !!foto,
        fotoPropria: !!caminhoFotoPerfil(foto),
        donoId: id,
        artista: faixas.length > 0,
      }}
    >
      {corpo}
    </EdicaoPerfil>
  );
}

export default function PerfilPage({ params }: PageProps<"/perfil/[id]">) {
  return (
    <Tela>
      <Suspense>
        <Conteudo params={params} />
      </Suspense>
    </Tela>
  );
}
