import Link from "next/link";
import { Suspense } from "react";

import { SeusSalvos } from "@/components/seus-salvos";
import { Tela } from "@/components/ui";
import { carregarRadio, reacoesDoUsuario } from "@/lib/radio/queries";

export const metadata = { title: "Salvos · radioOn" };

async function Conteudo() {
  const [radio, reacoes] = await Promise.all([carregarRadio(), reacoesDoUsuario().catch(() => null)]);
  return <SeusSalvos radio={radio} curtidas={reacoes?.like ?? new Set<string>()} />;
}

/** Salvos (30/12): o que era pessoal na Biblioteca, na aba Você (Rádio e Explorar voltam ao que eram antes da nav v3). */
export default function SalvosPage() {
  return (
    <Tela>
      <Link href="/voce" className="foco-claro flex min-h-11 w-fit items-center text-sm font-semibold text-brand underline underline-offset-2">Voltar a Você</Link>
      <Suspense fallback={<h1 className="text-2xl font-semibold">Salvos</h1>}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}
