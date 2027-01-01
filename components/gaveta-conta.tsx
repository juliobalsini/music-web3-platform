"use client";
/* eslint-disable @next/next/no-img-element -- avatar externo (Google), sem otimizador (cota). */

import { BookmarkSimpleIcon as Salvos, CaretRightIcon as CaretRight, ChartBarIcon as Numeros, GearSixIcon as Cog, SignOutIcon as LogOut, UserCircleIcon as UserRound, XIcon as X } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { entrarComGoogle, sair } from "@/app/login/actions";
import { BotaoGoogle, esquecerEntradaAutomatica } from "@/components/google-gis";
import { ItemInstalar } from "@/components/instalar-app";
import { loginPorCodigoLigado } from "@/lib/auth/codigo";
import { ROTULO_PAPEL, type Papel } from "@/lib/identidade/papeis";
import { buscarConexoes, type Conexoes } from "@/lib/seguir/conexoes-cliente";
import type { ResumoConta } from "@/lib/session";

// Conteúdo da gaveta ☰ e das conexões: só carrega quando alguém mira o botão (fora do JS inicial do layout).

const item = "foco-claro flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-tinta/10";

function Inicial({ nome, className }: { nome: string; className: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 font-bold text-sobre-destaque ${className}`}>
      {(nome || "?").slice(0, 1).toUpperCase()}
    </span>
  );
}

/**
 * Carrossel de conexões (#404): fotos de quem você segue e de quem te segue; tocar abre o perfil. Com poucas conexões,
 * completa com sugestões reais "Para conhecer" (#433), sempre no fim. Sem nada para mostrar, a linha não existe; o
 * esqueleto só aparece se a busca passar de 300 ms.
 */
export function CarrosselConexoes({ conexoes, carregando }: { conexoes: Conexoes | null; carregando: boolean }) {
  if (conexoes ? conexoes.itens.length === 0 : !carregando) return null;
  const proprias = conexoes ? conexoes.itens.filter((c) => !c.sugestao).length : 0;
  const temConexoes = proprias > 0;
  const soSugestoes = !!conexoes && !temConexoes;
  return (
    <section aria-label={soSugestoes ? "Para conhecer" : "Suas conexões"} data-testid="gaveta-conexoes" aria-busy={conexoes === null} className="-mx-4 flex flex-col gap-2">
      {soSugestoes && <h2 className="px-4 text-xs font-semibold text-tinta/70">Para conhecer</h2>}
      <ul className="trilho flex gap-3 overflow-x-auto px-4 pb-1">
        {conexoes === null
          ? [0, 1, 2, 3].map((i) => (
              <li key={i} aria-hidden="true" className="flex w-14 shrink-0 flex-col items-center gap-1">
                <span className="size-14 animate-pulse rounded-full bg-tinta/10 motion-reduce:animate-none" />
                <span className="h-3 w-10 rounded bg-tinta/10" />
              </li>
            ))
          : conexoes.itens.map((c) => (
              <li key={c.id} className="shrink-0" data-sugestao={c.sugestao ? "" : undefined}>
                <Link href={`/perfil/${c.id}`} className="foco-claro flex w-14 flex-col items-center gap-1 rounded-lg hover:opacity-80">
                  {c.foto ? (
                    <img src={c.foto} alt="" width={56} height={56} loading="lazy" referrerPolicy="no-referrer" className="size-14 rounded-full object-cover" />
                  ) : (
                    <Inicial nome={c.nome} className="size-14 text-lg" />
                  )}
                  <span translate="no" className="w-full truncate text-center text-xs font-medium">{c.nome}</span>
                </Link>
              </li>
            ))}
        {temConexoes && (
          <li className="shrink-0">
            <Link href="/seguindo" className="foco-claro flex w-14 flex-col items-center gap-1 rounded-lg text-brand hover:opacity-80">
              <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-tinta/10 text-sm font-bold tabular-nums">
                {conexoes!.total > proprias ? `+${conexoes!.total - proprias}` : <CaretRight className="size-5" aria-hidden="true" />}
              </span>
              <span className="w-full truncate text-center text-xs font-semibold">Ver todos</span>
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}

/**
 * Gaveta lateral (desliza da direita; fecha com toque fora, deslize para a direita, Esc ou ao navegar). Montada
 * fechada e aberta no quadro seguinte, para a 1ª abertura também deslizar.
 */
export function GavetaConta({ conta, aberta: pedida, fechar, caminho, semBotao, conquistados }: {
  conta: ResumoConta;
  aberta: boolean;
  fechar: () => void;
  caminho: string;
  semBotao: boolean;
  conquistados: Papel[];
}) {
  const [montada, setMontada] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMontada(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const aberta = pedida && montada;
  const inicioX = useRef<number | null>(null);
  const [conexoes, setConexoes] = useState<Conexoes | null>(null);
  const [carregando, setCarregando] = useState(false);
  const pediuConexoes = useRef(false);
  // Conexões só ao abrir a gaveta (nada de rede em toda página); a busca já pode ter saído no toque do botão.
  useEffect(() => {
    if (!aberta || !conta.logado || pediuConexoes.current) return;
    pediuConexoes.current = true;
    const t = setTimeout(() => setCarregando(true), 300);
    void buscarConexoes().then((c) => {
      clearTimeout(t);
      setConexoes(c);
    });
    return () => clearTimeout(t);
  }, [aberta, conta.logado]);

  return createPortal(
      <div className={`fixed inset-0 z-50 ${aberta ? "" : "pointer-events-none"}`} aria-hidden={!aberta}>
        <button
          type="button"
          tabIndex={aberta ? 0 : -1}
          aria-label="Fechar menu"
          onClick={() => fechar()}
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
            if (inicioX.current !== null && e.changedTouches[0].clientX - inicioX.current > 70) fechar();
            inicioX.current = null;
          }}
          className={`absolute inset-y-0 right-0 flex w-[min(20rem,88vw)] flex-col gap-4 overflow-y-auto overscroll-contain bg-fundo-2 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-200 ease-out ${aberta ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex justify-end">
            <button type="button" onClick={() => fechar()} aria-label="Fechar" className="foco-claro flex size-11 items-center justify-center rounded-full hover:bg-tinta/10">
              <X className="size-6" aria-hidden="true" />
            </button>
          </div>

          {conta.logado && semBotao ? (
            <>
              {/* #507: aberta do próprio perfil: sem o topo da conta; "Para conhecer", números, Salvos e Configurações. */}
              <CarrosselConexoes conexoes={conexoes} carregando={carregando} />
              <nav aria-label="Conta" className="flex flex-col">
                <Link href="/minha-radio" className={item}><Numeros className="size-5 text-brand" aria-hidden="true" />Seus números</Link>
                <Link href="/voce/salvos" className={item}><Salvos className="size-5 text-brand" aria-hidden="true" />Salvos</Link>
                <Link href="/ajustes" className={item}><Cog className="size-5 text-brand" aria-hidden="true" />Configurações</Link>
              </nav>
            </>
          ) : conta.logado ? (
            <>
              {/* Topo (#385, #398, #445): foto, nome e os papéis conquistados (sem pontos); tocar abre o perfil. */}
              <Link href={conta.id ? `/perfil/${conta.id}` : "/minha-radio"} data-testid="gaveta-conta" className="foco-claro flex items-center gap-3 rounded-2xl p-2 hover:bg-tinta/10">
                {conta.foto ? (
                  <img src={conta.foto} alt="" width={56} height={56} referrerPolicy="no-referrer" className="size-14 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-xl font-bold text-sobre-destaque">
                    {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-bold">{conta.nome ?? "Sua conta"}</span>
                  {/* #445: quem só ouve não ganha rótulo; Artista e/ou Playlister só depois de conquistados. */}
                  {conquistados.length > 0 && (
                    <span data-testid="gaveta-papel" className="text-sm font-semibold text-brand">
                      {conquistados.map((p) => ROTULO_PAPEL[p]).join(" · ")}
                    </span>
                  )}
                </span>
              </Link>
              <CarrosselConexoes conexoes={conexoes} carregando={carregando} />
              <nav aria-label="Conta" className="flex flex-col">
                <Link href={conta.id ? `/perfil/${conta.id}` : "/minha-radio"} className={item}><UserRound className="size-5 text-brand" aria-hidden="true" />Seu perfil</Link>
                <Link href="/minha-radio" className={item}><Numeros className="size-5 text-brand" aria-hidden="true" />Seus números</Link>
                <Link href="/ajustes" className={item}><Cog className="size-5 text-brand" aria-hidden="true" />Configurações</Link>
              </nav>
            </>
          ) : (
            <section aria-label="Crie sua conta" className="flex flex-col gap-3 rounded-2xl bg-tinta/10 p-4">
              <div className="flex items-center gap-2">
                <UserRound className="size-6 text-brand" aria-hidden="true" />
                <h2 className="text-lg font-bold">Crie sua conta</h2>
              </div>
              <p className="text-sm text-tinta/80 text-pretty">Guarde suas curtidas, siga artistas e crie playlists.</p>
              <form action={entrarComGoogle} className="flex flex-col gap-2">
                <input type="hidden" name="next" value={caminho} />
                {/* Só com a gaveta aberta: o GIS é global e um botão escondido roubaria o retorno do da tela. */}
                {aberta ? (
                  <BotaoGoogle next={caminho} rotulo="Continuar com Google" />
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

          {/* Rodapé (#385): links legais pequenos e Sair por último. */}
          <div className="mt-auto flex flex-col gap-1 border-t border-tinta/10 pt-2">
            <nav aria-label="Legal" className="flex items-center gap-1 px-1 text-sm text-[var(--ds-texto-2)]">
              <Link href="/privacidade" className="foco-claro inline-flex min-h-11 items-center rounded px-2 hover:text-[var(--ds-texto)] hover:underline">Privacidade</Link>
              <span aria-hidden="true">·</span>
              <Link href="/termos" className="foco-claro inline-flex min-h-11 items-center rounded px-2 hover:text-[var(--ds-texto)] hover:underline">Termos</Link>
            </nav>
            {conta.logado && (
              <form action={sair} onSubmit={esquecerEntradaAutomatica}>
                <button className={`${item} w-full`}><LogOut className="size-5 text-tinta/70" aria-hidden="true" />Sair</button>
              </form>
            )}
          </div>
        </aside>
      </div>,
    document.body,
  );
}

/** Conexões na aba Você (#475): mesma linha da gaveta, buscada ao abrir a tela. */
export function ConexoesDaConta() {
  const [conexoes, setConexoes] = useState<Conexoes | null>(null);
  useEffect(() => {
    let vivo = true;
    void buscarConexoes().then((c) => vivo && setConexoes(c));
    return () => {
      vivo = false;
    };
  }, []);
  return <CarrosselConexoes conexoes={conexoes} carregando />;
}
