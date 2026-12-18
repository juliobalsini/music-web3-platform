import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EstadoVazio } from "@/components/ds";
import { EditorStoryV3 } from "@/components/editor-story-v3/editor";
import { botao, Tela } from "@/components/ui";
import { loginPath } from "@/lib/auth/roles";
import { papeisDaConta } from "@/lib/identidade/queries";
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

async function Conteudo({ params }: { params: PageProps<"/stories/novo">["searchParams"] }) {
  const f = (await params).faixa;
  const faixa = typeof f === "string" ? f : null;
  // E2E: fora de produção, o perfil de demonstração abre o editor sem conta e "publica" só no aparelho.
  if (await perfilDemoAtivo()) return <EditorStoryV3 teste faixas={await faixasDoStory()} faixaInicial={faixa} />;
  const sessao = await getSessionRole();
  if (!sessao) redirect(loginPath("/stories/novo"));
  const ids = idsDaPlataforma(process.env.PLATFORM_STORY_IDS);
  const pode =
    podePublicarStory(sessao.role, sessao.userId, ids).pode ||
    podePublicarStory(sessao.role, sessao.userId, ids, await papeisDaConta(sessao.supabase, sessao.userId, sessao.role)).pode;
  // #398: sem barreira nem tela de escolher perfil; uma frase e o atalho para o que libera stories.
  if (!pode) return <SemStory />;
  return <EditorStoryV3 faixas={await faixasDoStory()} faixaInicial={faixa} />;
}

function SemStory() {
  return (
    <Tela centro>
      <div data-testid="story-sem-papel">
        <h1 className="sr-only">Novo story</h1>
        <EstadoVazio
          titulo="Stories são de quem publica"
          texto="Publique uma playlist ou uma música e poste o seu."
          acao={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/playlist/nova" className={botao}>Criar playlist</Link>
              <Link href="/enviar" className="foco-claro inline-flex min-h-12 items-center rounded-lg px-5 font-semibold text-[var(--ds-destaque)] hover:bg-[var(--ds-surface-2)]">Enviar música</Link>
            </div>
          }
        />
      </div>
    </Tela>
  );
}

/** Criar > Story abre direto o editor v3 em tela cheia (#443), já com a música no canvas (`?faixa=<id>` escolhe qual). */
export default function NovoStoryPage({ searchParams }: PageProps<"/stories/novo">) {
  return (
    <Suspense>
      <Conteudo params={searchParams} />
    </Suspense>
  );
}
