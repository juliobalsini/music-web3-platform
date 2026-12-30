"use client";
/* eslint-disable @next/next/no-img-element -- avatar externo (Google), sem otimizador (cota). */

import { CompassIcon as Compass, FilmReelIcon as Vibes, PlusIcon as Plus, RadioIcon as Radio, UserCircleIcon as Pessoa } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { aba, assinarFoco, FolhaCriar, SEM_NAV, tecladoAberto } from "@/components/nav-inferior";
import type { ResumoConta } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ativaClasse = (ativa: boolean) => (ativa ? "text-brand" : "text-tinta/70 hover:text-tinta");

/**
 * Navegação v3 (#475): Rádio | Explorar | ＋ | Vibes | Você (padrão mental do Instagram). O ＋ central, só ícone e maior,
 * abre a folha de criar; Você mostra a foto da pessoa e abre o próprio perfil (deslogado: ícone de pessoa → login).
 */
export function NavV3({ conta }: { conta: ResumoConta }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const teclado = useSyncExternalStore(assinarFoco, tecladoAberto, () => false);
  const oculta = teclado || SEM_NAV.some((p) => caminho === p || caminho.startsWith(`${p}/`));
  useEffect(() => {
    document.documentElement.toggleAttribute("data-nav-oculta", oculta);
    return () => document.documentElement.removeAttribute("data-nav-oculta");
  }, [oculta]);
  const e = (href: string) => (href === "/" ? caminho === "/" : caminho.startsWith(href));
  const item = (href: string, label: string, Icone: typeof Radio) => (
    <li key={href}>
      <Link href={href} aria-current={e(href) ? "page" : undefined} className={`${aba} ${ativaClasse(e(href))}`}>
        <Icone className="size-6" weight={e(href) ? "fill" : "regular"} aria-hidden="true" />
        {label}
      </Link>
    </li>
  );
  // #507: Você abre o PRÓPRIO perfil (dono, com edição por toque); /voce redireciona para ele. Visitante: login.
  const meuPerfil = conta.logado && conta.id && UUID.test(conta.id) ? `/perfil/${conta.id}` : null;
  const voce = e("/voce") || (!!meuPerfil && caminho === meuPerfil);
  return (
    <>
      <FolhaCriar aberto={aberto} fechar={() => setAberto(false)} />
      <nav aria-label="Principal" hidden={oculta} data-testid="nav-inferior" data-nav="v3" className="fixed inset-x-0 bottom-0 z-40 border-t border-tinta/10 bg-fundo pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
          {item("/", "Rádio", Radio)}
          {item("/explorar", "Explorar", Compass)}
          <li className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setAberto(true)}
              aria-haspopup="dialog"
              aria-label="Criar"
              data-testid="nav-criar"
              className="foco-claro flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque"
            >
              <Plus className="size-7" weight="bold" aria-hidden="true" />
            </button>
          </li>
          {item("/vibes", "Vibes", Vibes)}
          <li>
            <Link href={meuPerfil ?? (conta.logado ? "/voce" : "/login?next=/voce")} aria-current={voce ? "page" : undefined} data-testid="nav-voce" className={`${aba} ${ativaClasse(voce)}`}>
              {conta.logado && conta.foto ? (
                <img src={conta.foto} alt="" width={26} height={26} referrerPolicy="no-referrer" className={`size-[26px] rounded-full object-cover ring-2 ${voce ? "ring-brand" : "ring-transparent"}`} />
              ) : conta.logado ? (
                <span aria-hidden="true" className={`flex size-[26px] items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-xs font-bold text-sobre-destaque ring-2 ${voce ? "ring-brand" : "ring-transparent"}`}>
                  {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
                </span>
              ) : (
                <Pessoa className="size-6" weight={voce ? "fill" : "regular"} aria-hidden="true" />
              )}
              Você
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}
