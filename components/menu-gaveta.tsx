"use client";
/* eslint-disable @next/next/no-img-element -- avatar externo (Google), sem otimizador (cota). */

import { Cog, FileText, FolderOpen, LogIn, LogOut, Menu, ShieldCheck, Star, Upload, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { entrarComGoogle, sair } from "@/app/login/actions";
import { BotaoGoogle, CampoDicaGoogle, esquecerEntradaAutomatica } from "@/components/google-gis";
import { ItemInstalar } from "@/components/instalar-app";
import { botao } from "@/components/ui";
import { loginPorCodigoLigado } from "@/lib/auth/codigo";
import { gravarPreferencias } from "@/lib/preferencias/cliente";
import type { ResumoConta } from "@/lib/session";

const item = "foco-claro flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-tinta/10";

const semInscricao = () => () => {};

/** Menu ☰ e gaveta lateral (desliza da direita; fecha com toque fora, deslize para a direita, Esc ou ao navegar). */
export function MenuGaveta({ conta }: { conta: ResumoConta }) {
  const [aberta, setAberta] = useState(false);
  // A gaveta vai para o <body>: o topo sticky com desfoque criaria um bloco de contenção para o `fixed`.
  const noCliente = useSyncExternalStore(semInscricao, () => true, () => false);
  const caminho = usePathname();
  const inicioX = useRef<number | null>(null);
  const [anterior, setAnterior] = useState(caminho);
  if (anterior !== caminho) {
    setAnterior(caminho);
    setAberta(false);
  }

  // Preferências da conta valem neste aparelho (a conta vence; mudanças feitas aqui já foram salvas nela).
  const prefsConta = conta.prefs ? JSON.stringify(conta.prefs) : null;
  useEffect(() => {
    if (prefsConta) gravarPreferencias(JSON.parse(prefsConta));
  }, [prefsConta]);

  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberta(false);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberta]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        aria-label={conta.logado ? "Menu da conta" : "Abrir menu"}
        aria-haspopup="dialog"
        aria-expanded={aberta}
        data-testid="menu-abrir"
        className="foco-claro flex size-11 items-center justify-center rounded-full hover:bg-tinta/10"
      >
        {conta.logado ? (
          conta.foto ? (
            <img src={conta.foto} alt="" width={40} height={40} referrerPolicy="no-referrer" data-testid="menu-avatar" className="size-10 rounded-full object-cover ring-2 ring-brand" />
          ) : (
            <span aria-hidden="true" data-testid="menu-avatar" className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-base font-bold text-sobre-destaque ring-2 ring-brand">
              {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
            </span>
          )
        ) : (
          <Menu className="size-6" aria-hidden="true" />
        )}
      </button>

      {noCliente && createPortal(
      <div className={`fixed inset-0 z-50 ${aberta ? "" : "pointer-events-none"}`} aria-hidden={!aberta}>
        <button
          type="button"
          tabIndex={aberta ? 0 : -1}
          aria-label="Fechar menu"
          onClick={() => setAberta(false)}
          className={`absolute inset-0 bg-black/60 transition-opacity duration-200 ${aberta ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          data-testid="gaveta"
          inert={!aberta}
          onTouchStart={(e) => (inicioX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (inicioX.current !== null && e.changedTouches[0].clientX - inicioX.current > 70) setAberta(false);
            inicioX.current = null;
          }}
          className={`absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col gap-4 overflow-y-auto overscroll-contain bg-fundo-2 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-200 ease-out ${aberta ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex justify-end">
            <button type="button" onClick={() => setAberta(false)} aria-label="Fechar" className="foco-claro flex size-11 items-center justify-center rounded-full hover:bg-tinta/10">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>

          {conta.logado ? (
            <>
              <div className="flex items-center gap-3 px-1">
                {conta.foto ? (
                  <img src={conta.foto} alt="" width={56} height={56} referrerPolicy="no-referrer" className="size-14 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-xl font-bold text-sobre-destaque">
                    {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold">{conta.nome ?? "Sua conta"}</p>
                  <Link href="/minha-radio" className="foco-claro text-sm font-semibold text-brand underline underline-offset-2">Ver perfil</Link>
                </div>
              </div>
              <nav aria-label="Conta" className="flex flex-col">
                <Link href="/minha-radio" className={item}><Star className="size-5 text-brand" aria-hidden="true" />Seus pontos</Link>
                <Link href="/meus-envios" className={item}><FolderOpen className="size-5 text-brand" aria-hidden="true" />Meus envios</Link>
                <Link href="/enviar" className={item}><Upload className="size-5 text-brand" aria-hidden="true" />Enviar música</Link>
                <Link href="/seguindo" className={item}><Users className="size-5 text-brand" aria-hidden="true" />Seguindo</Link>
                <Link href="/ajustes" className={item}><Cog className="size-5 text-brand" aria-hidden="true" />Configurações</Link>
              </nav>
            </>
          ) : (
            <section aria-label="Crie sua conta" className="flex flex-col gap-3 rounded-2xl bg-tinta/10 p-4">
              <div className="flex items-center gap-2">
                <UserRound className="size-6 text-brand" aria-hidden="true" />
                <h2 className="text-lg font-bold">Crie sua conta</h2>
              </div>
              <p className="text-sm text-tinta/80 text-pretty">Salve seus pontos, crie playlists e envie música.</p>
              <form action={entrarComGoogle} className="flex flex-col gap-2">
                <input type="hidden" name="next" value={caminho} />
                <CampoDicaGoogle />
                {/* Só com a gaveta aberta: o GIS é global e um botão escondido roubaria o retorno do da tela. */}
                {aberta ? (
                  <BotaoGoogle
                    next={caminho}
                    reserva={
                      <button className={`${botao} !bg-none !bg-white !text-night-900 ring-1 ring-inset ring-[var(--ds-borda)]`}>
                        <LogIn className="size-5" aria-hidden="true" /> Continuar com Google
                      </button>
                    }
                  />
                ) : (
                  <div className="min-h-11" aria-hidden="true" />
                )}
              </form>
              <Link href={`/login?next=${encodeURIComponent(caminho)}`} className="foco-claro flex min-h-11 items-center justify-center text-sm font-semibold text-brand underline underline-offset-2">
                {loginPorCodigoLigado() ? "Entrar com código por e-mail" : "Entrar com link por e-mail"}
              </Link>
            </section>
          )}

          <ItemInstalar className={item} />

          <nav aria-label="Legal" className="mt-auto flex flex-col border-t border-tinta/10 pt-2">
            <Link href="/privacidade" className={item}><ShieldCheck className="size-5 text-tinta/70" aria-hidden="true" />Privacidade</Link>
            <Link href="/termos" className={item}><FileText className="size-5 text-tinta/70" aria-hidden="true" />Termos</Link>
            {conta.logado && (
              <form action={sair} onSubmit={esquecerEntradaAutomatica}>
                <button className={`${item} w-full`}><LogOut className="size-5 text-tinta/70" aria-hidden="true" />Sair</button>
              </form>
            )}
          </nav>
        </aside>
      </div>,
      document.body,
      )}
    </>
  );
}
