import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EditorStory } from "@/components/editor-story/editor";
import { StoryForm } from "@/components/story-form";
import { Tela } from "@/components/ui";
import { loginPath } from "@/lib/auth/roles";
import { perfilDemoAtivo } from "@/lib/perfil/dados";
import { carregarRadio } from "@/lib/radio/queries";
import { getSessionRole } from "@/lib/session";
import { idsDaPlataforma, podePublicarStory } from "@/lib/stories/rules";

export const metadata = { title: "Novo story · radioOn" };

type Busca = PageProps<"/stories/novo">["searchParams"];

/** Faixas que podem ir num story (as da Rádio), com o mínimo para a figurinha de música. */
async function faixasDoStory() {
  const radio = await carregarRadio();
  return radio.faixas.map((f) => ({ id: f.id, title: f.title, artistName: f.artistName, durationSec: f.durationSec, hasCover: f.hasCover }));
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const simples = (await searchParams).simples === "1";
  // E2E: fora de produção, o perfil de demonstração abre o editor sem conta e "publica" só no aparelho.
  const demo = !simples && (await perfilDemoAtivo());
  if (demo) return <EditorStory teste faixas={await faixasDoStory()} />;
  const sessao = await getSessionRole();
  if (!sessao) redirect(loginPath("/stories/novo"));
  if (!podePublicarStory(sessao.role, sessao.userId, idsDaPlataforma(process.env.PLATFORM_STORY_IDS)).pode) redirect("/onboarding");
  const faixas = await faixasDoStory();
  if (!simples) return <EditorStory faixas={faixas} />;
  // Formulário simples (reserva) até a fatia 4 do editor (#249).
  return (
    <Tela>
      <h1 className="text-2xl font-semibold text-balance">Novo story</h1>
      <p className="text-tinta/70 text-pretty">Foto e um trecho de 15 segundos de uma faixa. Fica 7 dias na Rádio e depois no seu perfil.</p>
      <StoryForm faixas={faixas} />
    </Tela>
  );
}

/** Criar > Story abre direto o editor em tela cheia (#249); `?simples=1` mantém o formulário de foto e música. */
export default function NovoStoryPage({ searchParams }: PageProps<"/stories/novo">) {
  return (
    <Suspense>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
