/* eslint-disable @next/next/no-img-element -- avatar externo (Google), sem otimizador (cota). */
import { BookmarkSimpleIcon as Salvos, ChartBarIcon as Numeros, GearSixIcon as Cog, SignOutIcon as LogOut, UserCircleIcon as Pessoa } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { sair } from "@/app/login/actions";
import { resolverConta } from "@/components/cabecalho";
import { ItemInstalar } from "@/components/instalar-app";
import { ConexoesDaConta } from "@/components/gaveta-conta";
import { Tela } from "@/components/ui";
import { ROTULO_PAPEL } from "@/lib/identidade/papeis";

export const metadata = { title: "Você · radioOn" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const item = "foco-claro flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-tinta/10";

async function Conteudo() {
  const conta = await resolverConta();
  if (!conta.logado) {
    return (
      <section aria-label="Entrar" className="flex flex-col gap-3 rounded-2xl bg-tinta/10 p-4">
        <Pessoa className="size-8 text-brand" aria-hidden="true" />
        <h1 className="text-2xl font-semibold text-balance">Você</h1>
        <p className="text-sm text-tinta/80 text-pretty">Guarde suas curtidas, siga artistas e crie playlists.</p>
        <Link href="/login?next=/voce" className="foco-claro flex min-h-11 items-center justify-center rounded-full bg-brand px-5 font-semibold text-sobre-destaque">Entrar</Link>
      </section>
    );
  }
  // #507: Você é o próprio perfil (a gaveta ☰ dele traz números, Salvos e Configurações). A lista abaixo só sobra para
  // as contas de demonstração do E2E, que não têm perfil próprio (id fora do formato uuid).
  if (conta.id && UUID.test(conta.id)) redirect(`/perfil/${conta.id}`);
  const conquistados = (conta.papeis ?? []).filter((p) => p !== "ouvinte");
  const perfil = conta.id ? `/perfil/${conta.id}` : "/minha-radio";
  return (
    <>
      <h1 className="sr-only">Você</h1>
      <Link href={perfil} data-testid="voce-conta" className="foco-claro flex items-center gap-3 rounded-2xl p-2 hover:bg-tinta/10">
        {conta.foto ? (
          <img src={conta.foto} alt="" width={64} height={64} referrerPolicy="no-referrer" className="size-16 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-2xl font-bold text-sobre-destaque">
            {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-lg font-bold">{conta.nome ?? "Sua conta"}</span>
          {conquistados.length > 0 && <span className="text-sm font-semibold text-brand">{conquistados.map((p) => ROTULO_PAPEL[p]).join(" · ")}</span>}
        </span>
      </Link>
      <ConexoesDaConta />
      <nav aria-label="Conta" className="flex flex-col">
        <Link href={perfil} className={item}><Pessoa className="size-5 text-brand" aria-hidden="true" />Seu perfil</Link>
        <Link href="/voce/salvos" className={item}><Salvos className="size-5 text-brand" aria-hidden="true" />Salvos</Link>
        <Link href="/minha-radio" className={item}><Numeros className="size-5 text-brand" aria-hidden="true" />Seus números</Link>
        <Link href="/ajustes" className={item}><Cog className="size-5 text-brand" aria-hidden="true" />Configurações</Link>
      </nav>
      <ItemInstalar className={item} />
      <div className="mt-2 flex flex-col gap-1 border-t border-tinta/10 pt-2">
        <nav aria-label="Legal" className="flex items-center gap-1 px-1 text-sm text-[var(--ds-texto-2)]">
          <Link href="/privacidade" className="foco-claro inline-flex min-h-11 items-center rounded px-2 hover:underline">Privacidade</Link>
          <span aria-hidden="true">·</span>
          <Link href="/termos" className="foco-claro inline-flex min-h-11 items-center rounded px-2 hover:underline">Termos</Link>
        </nav>
        <form action={sair}>
          <button className={`${item} w-full`}><LogOut className="size-5 text-tinta/70" aria-hidden="true" />Sair</button>
        </form>
      </div>
    </>
  );
}

export default function VocePage() {
  return (
    <Tela>
      <Suspense fallback={<h1 className="text-2xl font-semibold">Você</h1>}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}
