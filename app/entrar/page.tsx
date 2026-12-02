import { Suspense } from "react";

import { TelaLogin } from "@/app/login/tela";
import { EntrarPorLink } from "@/components/entrar-por-link";
import { Tela } from "@/components/ui";
import { parseLinkCodigo } from "@/lib/auth/codigo";

// O link do e-mail traz o código na URL: nada dela vai para outros sites como Referer.
export const metadata = { title: "Entrar · radioOn", referrer: "no-referrer" as const };

async function Conteudo({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const link = parseLinkCodigo(await searchParams);
  if (!link) return <TelaLogin searchParams={searchParams} />;
  return (
    <Tela centro>
      <h1 className="text-center text-2xl font-semibold text-balance">Entre na radioOn</h1>
      <EntrarPorLink link={link} />
    </Tela>
  );
}

/** Rota direta do login (issue #120); com `codigo` e `email` (botão do e-mail, #254), entra sozinho. */
export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <Suspense>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  );
}
