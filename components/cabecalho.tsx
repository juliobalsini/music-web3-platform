import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { LogoCabecalho } from "@/components/logo-cabecalho";
import { MarcaRolagem } from "@/components/marca-rolagem";
import { MenuGaveta } from "@/components/menu-gaveta";
import { cookies } from "next/headers";

import { ID_DEMO_PERFIL } from "@/lib/perfil/dados";
import { nav3Ativa } from "@/lib/nav3";
import { demoAtivo } from "@/lib/radio/demo";
import { getResumoConta, type ResumoConta } from "@/lib/session";

const VISITANTE: ResumoConta = { logado: false, nome: null, foto: null };
/**
 * E2E (#385, #398): a prévia não tem conta; fora de produção, o cookie `radioon_demo_menu` mostra a gaveta logada:
 * `1` = artista; `ouvinte` e `playlister` simulam a conquista (aviso "Agora você é Playlister").
 */
const DEMO: Record<string, ResumoConta> = {
  "1": { logado: true, nome: "Lia Norte", foto: "/demo/artista-lia.svg", papel: "artista", papeis: ["ouvinte", "artista"], id: ID_DEMO_PERFIL },
  ouvinte: { logado: true, nome: "Teo Sul", foto: null, papel: "ouvinte", papeis: ["ouvinte"], id: "demo-teo" },
  playlister: { logado: true, nome: "Teo Sul", foto: null, papel: "playlister", papeis: ["ouvinte", "playlister"], id: "demo-teo" },
};

/** Conta do topo/barra (demo em E2E; sem Supabase, visitante). */
export async function resolverConta(): Promise<ResumoConta> {
  try {
    const v = demoAtivo() ? ((await cookies()).get("radioon_demo_menu")?.value ?? "") : "";
    const demo = Object.hasOwn(DEMO, v) ? DEMO[v] : undefined;
    return demo ?? (await getResumoConta());
  } catch {
    return VISITANTE; // Sem Supabase (testes/prévias): trata como visitante.
  }
}

async function Menu() {
  const conta = await resolverConta();
  // Navegação v3 (#475): o topo fica só com a marca; o menu ☰ vira a aba Você (a conta continua sincronizada aqui).
  return <MenuGaveta conta={conta} semBotao={await nav3Ativa()} />;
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
