"use client";
/* eslint-disable @next/next/no-img-element -- avatar externo (Google), sem otimizador (cota). */

import { ListIcon as Menu } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { AvisoConquista } from "@/components/aviso-conquista";
import type { Papel } from "@/lib/identidade/papeis";
import { publicarPapeis } from "@/lib/identidade/papeis-cliente";
import { gravarPreferencias } from "@/lib/preferencias/cliente";
import { buscarConexoes } from "@/lib/seguir/conexoes-cliente";
import type { ResumoConta } from "@/lib/session";

// A gaveta (Google, instalar, conexões, links) só baixa quando alguém mira o ☰: fora do JS inicial de toda página.
// Import manual em vez de `next/dynamic`, como no login contextual: sem Suspense nem timers.
type Gaveta = typeof import("@/components/gaveta-conta").GavetaConta;
let pedidoGaveta: Promise<Gaveta> | null = null;
const carregarGaveta = () => (pedidoGaveta ??= import("@/components/gaveta-conta").then((m) => m.GavetaConta).catch((e: unknown) => {
  pedidoGaveta = null; // sem rede para o chunk: tenta de novo no próximo toque
  throw e;
}));

const semInscricao = () => () => {};

/** Menu ☰ e gaveta lateral (desliza da direita; fecha com toque fora, deslize para a direita, Esc ou ao navegar). */
export function MenuGaveta({ conta, semBotao = false }: { conta: ResumoConta; semBotao?: boolean }) {
  const conquistados = (conta.logado ? (conta.papeis ?? []) : []).filter((p) => p !== "ouvinte");
  const chavePapeis = conquistados.join();
  useEffect(() => {
    publicarPapeis(chavePapeis ? (chavePapeis.split(",") as Papel[]) : []);
  }, [chavePapeis]);
  const [aberta, setAberta] = useState(false);
  // A gaveta vai para o <body>: o topo sticky com desfoque criaria um bloco de contenção para o `fixed`.
  const noCliente = useSyncExternalStore(semInscricao, () => true, () => false);
  const caminho = usePathname();
  // #507 (nav v3): o ☰ mora no topo direito do PRÓPRIO perfil (a aba Você abre o perfil); nas outras telas, só a marca.
  const noMeuPerfil = conta.logado && !!conta.id && caminho === `/perfil/${conta.id}`;
  const mostrarBotao = !semBotao || noMeuPerfil;
  const [GavetaConta, setGavetaConta] = useState<Gaveta | null>(null);
  // Intenção (dedo/mouse/foco no ☰): baixa a gaveta e, logado, já pede as conexões.
  const preparar = () => {
    if (conta.logado) void buscarConexoes();
    void carregarGaveta().then((g) => setGavetaConta(() => g), () => {});
  };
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
      {conta.logado && <AvisoConquista id={conta.id} papeis={conta.papeis} />}
      {!mostrarBotao ? null : (
      <button
        type="button"
        onPointerDown={preparar}
        onPointerEnter={preparar}
        onFocus={preparar}
        onClick={() => {
          preparar();
          setAberta(true);
        }}
        aria-label={conta.logado ? "Menu da conta" : "Abrir menu"}
        aria-haspopup="dialog"
        aria-expanded={aberta}
        data-testid="menu-abrir"
        className={`foco-claro flex min-h-11 min-w-11 items-end justify-center self-end rounded-full ${conta.logado && !semBotao ? "pb-[1.5px]" : ""}`}
      >
        {/* #431: referência = ponto MAIS BAIXO da logo, a base do bloco laranja "On" (258/270 da altura da imagem, onde o
            gramofone se apoia) ≈ 1,1 px acima do pé do botão (a logo tem 48 px e desce 1 px). Tamanhos mantidos (foto 40 px,
            ☰ 28 px); só muda a posição. Foto: o anel de 2 px fica fora da caixa; pb 1,5 px põe o pé do anel ≈ 1,6 px abaixo
            da linha (compensação óptica: círculo apoiado em reta parece flutuar). ☰: sem fundo (nem no hover, que "gruda"
            no toque); o traço de baixo fica a 56/256 do pé do ícone (6,1 px em 28 px), daí −5 px: −5 + 6,1 ≈ 1,1 px.
            Alvo de toque ≥ 44 px, invisível. */}
        {semBotao ? (
          <Menu className="-mb-[5px] size-7" aria-hidden="true" data-testid="menu-icone" />
        ) : conta.logado ? (
          conta.foto ? (
            <img src={conta.foto} alt="" width={40} height={40} referrerPolicy="no-referrer" data-testid="menu-avatar" className="size-10 rounded-full object-cover ring-2 ring-brand" />
          ) : (
            <span aria-hidden="true" data-testid="menu-avatar" className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sm font-bold text-sobre-destaque ring-2 ring-brand">
              {(conta.nome ?? "?").slice(0, 1).toUpperCase()}
            </span>
          )
        ) : (
          <Menu className="-mb-[5px] size-7" aria-hidden="true" data-testid="menu-icone" />
        )}
      </button>
      )}

      {noCliente && GavetaConta && (
        <GavetaConta conta={conta} aberta={aberta} fechar={() => setAberta(false)} caminho={caminho} semBotao={semBotao} conquistados={conquistados} />
      )}
    </>
  );
}
