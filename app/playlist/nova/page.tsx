import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NovaPlaylist } from "@/components/nova-playlist";
import { Tela } from "@/components/ui";
import { loginPath } from "@/lib/auth/roles";
import { demoEditorLigado } from "@/lib/playlists/demo-editor";
import { getSessionRole } from "@/lib/session";

export const metadata = { title: "Nova playlist · radioOn" };

async function Conteudo() {
  if (!(await demoEditorLigado()) && !(await getSessionRole())) redirect(loginPath("/playlist/nova"));
  // Sem página intermediária (#385): o rascunho é criado (ou reaproveitado) ao chegar e o editor abre direto.
  return <NovaPlaylist />;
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
