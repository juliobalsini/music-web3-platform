import { redirect } from "next/navigation";
import { Suspense } from "react";

import { EditorPlaylist } from "@/components/editor-playlist";
import { Tela } from "@/components/ui";
import { loginPath } from "@/lib/auth/roles";
import { demoEditorLigado } from "@/lib/playlists/demo-editor";
import { temaAtual } from "@/lib/playlists/tema";
import { carregarRadio } from "@/lib/radio/queries";
import { getSessionRole } from "@/lib/session";

export const metadata = { title: "Nova playlist · radioOn" };

async function Conteudo() {
  const radioP = carregarRadio();
  radioP.catch(() => {}); // sem sessão vai para o login: a leitura antecipada não vira rejeição solta
  if (!(await demoEditorLigado()) && !(await getSessionRole())) redirect(loginPath("/playlist/nova"));
  const radio = await radioP;
  // Sem espera (#442): o editor abre na hora com um rascunho otimista; o rascunho nasce (ou é reaproveitado) no
  // servidor em segundo plano e a URL vira /playlist/<id> sem remontar a tela.
  return (
    <EditorPlaylist
      id={null}
      titulo=""
      descricao=""
      faixas={[]}
      catalogo={radio.faixas.slice(0, 300)}
      publicada={false}
      tema={temaAtual(new Date().getTime())}
      faixasDoTema={radio.hub.tema.faixas}
      emAlta={radio.emAlta.map((i) => i.faixa.id)}
    />
  );
}

export default function NovaPlaylistPage() {
  return (
    <Tela>
      <Suspense>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}
