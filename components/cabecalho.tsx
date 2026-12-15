import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { LogoCabecalho } from "@/components/logo-cabecalho";
import { MarcaRolagem } from "@/components/marca-rolagem";
import { MenuGaveta } from "@/components/menu-gaveta";
import { cookies } from "next/headers";

import { demoAtivo } from "@/lib/radio/demo";
import { getResumoConta, type ResumoConta } from "@/lib/session";

const VISITANTE: ResumoConta = { logado: false, nome: null, foto: null };
/** E2E (#385): a prévia não tem conta; fora de produção, o cookie `radioon_demo_menu=1` mostra a gaveta logada. */
const DEMO: ResumoConta = { logado: true, nome: "Lia Norte", foto: "/demo/artista-lia.svg", papel: "artista" };

async function Menu() {
  let conta = VISITANTE;
  try {
    conta = demoAtivo() && (await cookies()).get("radioon_demo_menu")?.value === "1" ? DEMO : await getResumoConta();
  } catch {
    // Sem Supabase (testes/prévias): trata como visitante.
  }
  return <MenuGaveta conta={conta} />;
}

/** Topo de todas as telas: só a logo à esquerda e o menu ☰ à direita (a gaveta traz conta e links legais). */
export function Cabecalho() {
  const classe = "topo-fixo sticky top-0 z-30 w-full";
  const interno = "mx-auto flex h-14 w-full max-w-md items-end justify-between pb-1.5 gap-4 px-4";
  // Os hooks de rota (pathname) exigem fronteira de Suspense; o fallback é só a logo estática.
  return (
    <Suspense
      fallback={
        <header className={classe}>
          <div className={interno}>
            <Link href="/" aria-label="radioOn, início" className="inline-flex min-h-11 items-end">
              <Logo className="h-12 w-auto translate-y-px" />
            </Link>
          </div>
        </header>
      }
    >
      <header role="banner" className={classe}>
        <MarcaRolagem />
        <div className={interno}>
          <LogoCabecalho />
          <Suspense fallback={<MenuGaveta conta={VISITANTE} />}>
            <Menu />
          </Suspense>
        </div>
      </header>
    </Suspense>
  );
}
