import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EstadoVazio } from "@/components/ds";
import { Ajuda } from "@/components/ds/interativos";
import { UploadForm } from "@/components/upload-form";
import { botao, Mensagem, Tela } from "@/components/ui";
import { loginPath, papelNoEnvio } from "@/lib/auth/roles";
import { getSessionRole } from "@/lib/session";
import { envioDemo } from "@/lib/storage/demo-envio";

import { confirmarArtista } from "./actions";

export const metadata = { title: "Enviar música · radioOn" };

async function Conteudo({ searchParams }: Pick<PageProps<"/enviar">, "searchParams">) {
  const demo = await envioDemo();
  if (demo) return demo === "ouvinte" ? <UploadForm artista="Teo Sul" ativaArtista /> : <UploadForm artista="Artista de teste" />;
  const sessao = await getSessionRole();
  if (!sessao) redirect(loginPath("/enviar"));
  const { erro } = await searchParams;
  const papel = papelNoEnvio(sessao.role);
  if (papel === "confirma") {
    return (
      <Tela centro>
        <h1 className="text-2xl font-semibold text-balance">Enviar faixa</h1>
        {erro && <Mensagem tipo="erro">Não deu certo. Tente de novo.</Mensagem>}
        <EstadoVazio
          titulo="Envie como artista"
          texto="Sua conta passa a ser de artista."
          acao={
            <form action={confirmarArtista}>
              <button className={botao}>Usar como artista</button>
            </form>
          }
        />
        <Ajuda titulo="O que muda?">
          Suas playlists continuam suas. Criar ou mudar a programação por horário fica só para playlisters.
        </Ajuda>
      </Tela>
    );
  }
  const { data: perfil } = await sessao.supabase.from("profiles").select("display_name").eq("id", sessao.userId).maybeSingle();
  return <UploadForm artista={perfil?.display_name || "Você"} ativaArtista={papel === "ativa"} />;
}

export default function EnviarPage({ searchParams }: PageProps<"/enviar">) {
  return (
    <Suspense>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
