"use client";

import { Prateleira, Trilho } from "@/components/ds/interativos";
import { SealCheckIcon as BadgeCheck } from "@phosphor-icons/react";
import Link from "next/link";

import { CapaArte } from "@/components/capa";
import { curadorDaSelecao, curadoresAtivos } from "@/lib/radio/curadores";
import { usePreferencias } from "@/lib/preferencias/cliente";
import { ordenarPorGostos, type ArtistaResumo, type Selecao } from "@/lib/radio/home";
import { capaGerada } from "@/lib/radio/rules";

/** Seleção radioOn: playlists automáticas da plataforma (gêneros dos seus gostos primeiro). */
export function SelecaoRadioOn({ lista: base }: { lista: Selecao[] }) {
  const { gostos, climas } = usePreferencias();
  const lista = ordenarPorGostos(base, gostos, climas);
  if (lista.length === 0) return null;
  return (
    <Prateleira titulo="Seleção radioOn" apoio="Playlists que se atualizam sozinhas" total={lista.length}>
      <Trilho visiveis={2}>
        {lista.map((s) => (
          <li key={s.id} className="snap-start">
            <Link href={`/playlist/${s.id}`} className="relative flex flex-col gap-1.5 rounded-xl">
              <CapaArte title={s.title} className="aspect-square w-full !rounded-xl" />
              <span className="line-clamp-2 text-sm font-semibold leading-tight">{s.title}</span>
              <span className="flex items-center gap-1 text-xs text-tinta/70">
                <span className="truncate">{curadorDaSelecao(s).nome}</span>
                <BadgeCheck aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                <span className="sr-only">, {s.faixas.length} {s.faixas.length === 1 ? "faixa" : "faixas"}</span>
              </span>
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Curadores oficiais com playlist na Seleção (só aparece com 3 ou mais): avatar com selo e nome; leva ao perfil. */
export function CuradoresOficiais({ lista }: { lista: Selecao[] }) {
  const curadores = curadoresAtivos(lista);
  if (curadores.length < 3) return null;
  return (
    <Prateleira titulo="Playlisters oficiais" apoio="A curadoria da radioOn por gênero" total={curadores.length} data-testid="curadores-oficiais">
      <Trilho visiveis={3}>
        {curadores.map((c) => (
          <li key={c.id}>
            <Link href={`/perfil/${c.id}`} className="flex flex-col items-center gap-1 rounded-lg py-1 text-center">
              <span className="relative">
                <span aria-hidden="true" style={{ background: capaGerada(c.nome).fundo }} className="flex size-16 items-center justify-center rounded-full text-2xl font-bold text-tinta">
                  {c.nome.split(" ").at(-1)?.charAt(0).toUpperCase()}
                </span>
                <BadgeCheck aria-hidden="true" className="absolute -right-1 -bottom-1 size-6 rounded-full bg-fundo text-brand" />
              </span>
              <span className="w-full truncate text-sm font-semibold">{c.nome}</span>
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** Artistas sem story de bio ainda: avatar, nome e nº de faixas; leva ao perfil. */
export function ListaArtistas({ lista }: { lista: ArtistaResumo[] }) {
  if (lista.length === 0) return null;
  return (
      <Trilho visiveis={4}>
        {lista.map((a) => (
          <li key={a.id}>
            <Link href={`/perfil/${a.id}`} className="flex flex-col items-center gap-1 rounded-lg py-1 text-center">
              <span aria-hidden="true" style={{ background: capaGerada(a.name).fundo }} className="flex size-16 items-center justify-center rounded-full text-2xl font-bold text-tinta">
                {a.name.charAt(0).toUpperCase()}
              </span>
              <span className="w-full truncate text-sm font-semibold">{a.name}</span>
              <span className="text-xs text-tinta/70">{a.faixas} {a.faixas === 1 ? "faixa" : "faixas"}</span>
            </Link>
          </li>
        ))}
      </Trilho>
  );
}
