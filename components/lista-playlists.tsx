"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { apagarPlaylist } from "@/app/playlist/actions";
import { CapaPlaylist } from "@/components/capa-playlist";
import { MenuMais } from "@/components/ds/interativos";
import { PainelCompartilharAlvo } from "@/components/story-paineis";
import { FILTROS, filtrarPlaylists, subtituloPlaylist, type FiltroPlaylists } from "@/lib/playlists/lista";

export type ItemPlaylist = {
  id: string;
  title: string;
  is_public: boolean;
  faixas: number;
  capa: string | null;
  mosaico: { id: string; title: string; hasCover: boolean }[];
};

const ROTULO: Record<FiltroPlaylists, string> = { todas: "Todas", publicadas: "Publicadas", rascunhos: "Rascunhos" };

/** Playlists do dono: linhas com capa/mosaico de 56 px, chips de filtro e menu ⋯ (editar, compartilhar, apagar). */
export function ListaPlaylists({ itens }: { itens: ItemPlaylist[] }) {
  const [filtro, setFiltro] = useState<FiltroPlaylists>("todas");
  const [compartilhar, setCompartilhar] = useState<ItemPlaylist | null>(null);
  const [, iniciar] = useTransition();
  const router = useRouter();
  const lista = filtrarPlaylists(itens, filtro);

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Filtrar playlists" className="flex gap-2">
        {FILTROS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => setFiltro(f)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${filtro === f ? "bg-brand text-sobre-destaque" : "bg-tinta/10 hover:bg-tinta/15"}`}
          >
            {ROTULO[f]}
          </button>
        ))}
      </div>
      {lista.length === 0 ? (
        <p className="text-sm text-tinta/70">Nada aqui ainda.</p>
      ) : (
        <ul data-testid="lista-playlists" className="flex flex-col gap-1">
          {lista.map((p) => (
            <li key={p.id} className="flex items-center gap-1">
              <Link
                href={p.is_public ? `/playlist/${p.id}` : `/playlist/${p.id}?editar=1`}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl py-1 hover:bg-tinta/5"
              >
                <CapaPlaylist titulo={p.title} faixas={p.mosaico} capa={p.capa} className="size-14" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.title}</span>
                  <span className="block truncate text-sm text-[var(--ds-texto-2)]">{subtituloPlaylist(p.is_public, p.faixas)}</span>
                </span>
              </Link>
              <MenuMais
                rotulo={`Mais ações de ${p.title}`}
                itens={[
                  { rotulo: "Editar", aoEscolher: () => router.push(`/playlist/${p.id}?editar=1`) },
                  ...(p.is_public ? [{ rotulo: "Compartilhar", aoEscolher: () => setCompartilhar(p) }] : []),
                  {
                    rotulo: "Apagar",
                    perigo: true,
                    aoEscolher: () => {
                      if (confirm("Apagar esta playlist? Isso não pode ser desfeito.")) iniciar(() => apagarPlaylist(p.id));
                    },
                  },
                ]}
              />
            </li>
          ))}
        </ul>
      )}
      {compartilhar && (
        <div className="fixed inset-0 z-50">
          <PainelCompartilharAlvo
            caminho={`/playlist/${compartilhar.id}`}
            texto={`${compartilhar.title} na radioOn`}
            cartaoUrl={`/api/playlists/${compartilhar.id}/cartao`}
            arquivo={`playlist-radioon-${compartilhar.id}.png`}
            onFechar={() => setCompartilhar(null)}
          />
        </div>
      )}
    </div>
  );
}
