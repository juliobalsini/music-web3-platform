"use client";

import { useMemo, useState } from "react";

import { Segmentado } from "@/components/ds/interativos";
import { ListaFaixas } from "@/components/lista-faixas";
import { ordenarFaixas } from "@/lib/radio/catalogo";
import type { FaixaListada } from "@/lib/radio/rules";

type OrdemLista = "recentes" | "az";
const OPCOES: Record<OrdemLista, { nome: string }> = { recentes: { nome: "Mais recentes" }, az: { nome: "A–Z" } };

/**
 * Explorar → "Todas as faixas" (#432): o catálogo completo que vivia no chip "Faixas" da Rádio, com a mesma ordenação
 * (Mais recentes / A–Z), numa lista corrida (sem rolagem interna). `#todas-as-faixas` recebe os links antigos `/?f=faixas`.
 */
export function TodasAsFaixas({ faixas }: { faixas: FaixaListada[] }) {
  const [ordem, setOrdem] = useState<OrdemLista>("recentes");
  const lista = useMemo(() => ordenarFaixas(faixas, ordem), [faixas, ordem]);
  return (
    <section id="todas-as-faixas" aria-label="Todas as faixas" data-testid="todas-as-faixas" className="flex scroll-mt-20 flex-col gap-1">
      <h2 className="text-lg font-bold">Todas as faixas</h2>
      <div className="-mx-4">
        <Segmentado titulo="Ordenar" nome="ordem-faixas" valores={["recentes", "az"] as const} opcoes={OPCOES} valor={ordem} aoMudar={setOrdem} />
      </div>
      <ListaFaixas rotulo="Todas as faixas" faixas={lista} />
    </section>
  );
}
