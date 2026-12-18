import Link from "next/link";

import { Capa } from "@/components/capa";
import { CriarDestaque } from "@/components/criar-destaque";
import { DestaquesDoDono } from "@/components/destaques-do-dono";
import { MenuEnvio } from "@/components/envios";
import { LinhaStories } from "@/components/faixa-stories";
import { PerfilDeArtista, PerfilDeOuvinte } from "@/components/perfil-identidades";
import { linha } from "@/components/ui";
import { contagem } from "@/lib/envios/rules";
import { carregarDadosPerfil, dadosDemo, perfilDemoAtivo } from "@/lib/perfil/dados";
import { descobertasDaSemana, fatiasDeGeneros, perfilSonoro } from "@/lib/radio/perfil";
import { rotuloGenero } from "@/lib/radio/generos";
import { carregarRadio } from "@/lib/radio/queries";
import { resumoSemana } from "@/lib/radio/rules";
import { destaquesDoDono, type DestaqueDoDono } from "@/lib/stories/destaques-queries";
import { faixasDosStories } from "@/lib/stories/faixas";
import { type Story, separarArquivo } from "@/lib/stories/rules";

/**
 * Gestão do dono (#428), só no modo Editar do próprio perfil: ⋯ de cada faixa (editar/apagar), stories no ar e
 * Arquivo com os destaques, ajustes do artista (nome artístico, moods, "Ouça primeiro", story de bio) e gostos.
 * Criar story fica na aba Criar e as playlists na Biblioteca; as estatísticas ficam em "Seus números".
 */
export async function GestaoDoDono() {
  const [radio, demo] = await Promise.all([carregarRadio(), perfilDemoAtivo()]);
  const agoraMs = new Date().getTime();
  const dados = demo ? dadosDemo(radio, agoraMs) : await carregarDadosPerfil();
  if (!dados || dados.anonimo || !dados.conta) return null;
  const { userId, conta, painel } = dados;
  const ehArtista = !!painel && painel.faixas.length > 0;

  const meus: Story[] = dados.stories.filter((st) => !st.hidden).map((st) => ({
    id: st.id, authorId: userId, authorName: "Você", isPlatform: false, body: st.body, hasImage: false, trackId: st.track_id, clipStart: null, createdAt: st.created_at,
  }));
  const { noAr, arquivados } = separarArquivo(meus, agoraMs);
  const destaques: DestaqueDoDono[] = arquivados.length === 0 ? [] : demo ? [{ id: "00000000-0000-4000-8000-00000000d511", titulo: "Turnê" }] : await destaquesDoDono(userId);

  const semana = resumoSemana(dados.escutas, radio.faixas, agoraMs, 50);
  const generos = fatiasDeGeneros(semana.generos, (id) => rotuloGenero(id) ?? id);
  const sonoro = perfilSonoro(generos, semana.escutas, descobertasDaSemana(dados.escutas, radio.faixas, agoraMs));

  return (
    <div className="flex flex-col gap-8" data-testid="seus-conteudos">
      {ehArtista && painel && (
        <section aria-label="Suas faixas" data-testid="suas-faixas" className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Suas faixas</h2>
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
      )}
      {(noAr.length > 0 || arquivados.length > 0) && (
        <section aria-label="Stories e destaques" className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Stories e destaques</h2>
          {noAr.length > 0 && <LinhaStories modo="autor" titulo="" rotulo="Stories no ar" bios={[]} postados={noAr} seguidos={[]} faixas={faixasDosStories(radio.faixas, noAr)} agora={agoraMs} />}
          {arquivados.length > 0 && (
            <div className="mt-2 flex flex-col gap-2" data-testid="stories-arquivados">
              <h3 className="text-base font-bold">Anteriores</h3>
              <LinhaStories modo="autor" titulo="" rotulo="Stories anteriores" bios={[]} postados={arquivados} seguidos={[]} faixas={faixasDosStories(radio.faixas, arquivados)} agora={agoraMs} />
              <CriarDestaque
                titulos={destaques.map((d) => d.titulo)}
                stories={arquivados.map((st) => ({
                  id: st.id,
                  rotulo: st.body?.split("\n")[0] || (st.trackId ? (radio.faixas.find((f) => f.id === st.trackId)?.title ?? "Story") : "Story"),
                  data: new Date(st.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
                }))}
              />
              <DestaquesDoDono destaques={destaques} />
            </div>
          )}
        </section>
      )}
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
  );
}
