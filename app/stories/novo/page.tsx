import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EditorStory } from "@/components/editor-story/editor";
import { loginPath } from "@/lib/auth/roles";
import { perfilDemoAtivo } from "@/lib/perfil/dados";
import { carregarRadio } from "@/lib/radio/queries";
import { getSessionRole } from "@/lib/session";
import { idsDaPlataforma, podePublicarStory } from "@/lib/stories/rules";

export const metadata = { title: "Novo story · radioOn" };

/** Faixas que podem ir num story (as da Rádio), com o mínimo para a figurinha de música. */
async function faixasDoStory() {
  const radio = await carregarRadio();
  return radio.faixas.map((f) => ({ id: f.id, title: f.title, artistName: f.artistName, durationSec: f.durationSec, hasCover: f.hasCover }));
}

async function Conteudo() {
  // E2E: fora de produção, o perfil de demonstração abre o editor sem conta e "publica" só no aparelho.
  if (await perfilDemoAtivo()) return <EditorStory teste faixas={await faixasDoStory()} />;
  const sessao = await getSessionRole();
  if (!sessao) redirect(loginPath("/stories/novo"));
  if (!podePublicarStory(sessao.role, sessao.userId, idsDaPlataforma(process.env.PLATFORM_STORY_IDS)).pode) redirect("/onboarding");
  return <EditorStory faixas={await faixasDoStory()} />;
}

/** Criar > Story abre direto o editor em tela cheia (#249): fundos, foto com filtros, texto, música e figurinhas. */
export default function NovoStoryPage() {
  return (
    <Suspense>
      <Conteudo />
    </Suspense>
  );
}
