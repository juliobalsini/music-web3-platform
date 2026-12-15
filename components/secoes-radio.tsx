import { PlayIcon as Play } from "@phosphor-icons/react/ssr";
import { Prateleira, Trilho } from "@/components/ds/interativos";
import Link from "next/link";

import { CapaPlaylist } from "@/components/capa-playlist";

import type { PlaylisterResumo, PlaylistSemana } from "@/lib/radio/queries";

export function PlayVazio() {
  // Sem faixa não há o que tocar: o círculo é só marca, sem brilho nem botão.
  return (
    <div
      aria-hidden="true"
      data-testid="play-vazio"
      className="flex size-24 select-none items-center justify-center rounded-full bg-tinta/10 ring-1 ring-tinta/15"
    >
      <Play weight="fill" className="size-10 text-tinta/30" aria-hidden="true" />
    </div>
  );
}

export function EstadoVazio() {
  return (
    <section aria-labelledby="vazio" className="flex flex-col items-center gap-5 py-10 text-center">
      <PlayVazio />
      <div className="flex flex-col gap-2">
        <h2 id="vazio" className="text-xl font-semibold text-balance">Nenhuma faixa ainda</h2>
        <p className="text-tinta/70 text-pretty">Volte daqui a pouco: novas músicas chegam todo dia.</p>
      </div>
    </section>
  );
}

export function PlaylistersEmAlta({ lista }: { lista: PlaylisterResumo[] }) {
  if (lista.length === 0) return null;
  return (
    <Prateleira titulo="Playlisters em alta" total={lista.length}>
      <Trilho visiveis={4}>
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={`/perfil/${p.id}`} className="flex flex-col items-center gap-1 rounded-lg py-1 text-center">
              <span
                aria-hidden="true"
                className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-2xl font-bold text-sobre-destaque"
              >
                {p.name.charAt(0).toUpperCase()}
              </span>
              <span className="w-full truncate text-sm font-semibold">{p.name}</span>
              <span className="text-xs text-tinta/70">{p.playlists} {p.playlists === 1 ? "playlist" : "playlists"}</span>
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

export function PlaylistsDaSemana({ lista, titulo = "Playlists da semana" }: { lista: PlaylistSemana[]; titulo?: string }) {
  if (lista.length === 0) return null;
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">{titulo}</h2>
      <ul data-testid="lista-playlists-capinha" className="flex flex-col gap-1">
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={`/playlist/${p.id}`} className="flex min-h-14 items-center gap-3 rounded-xl py-1 hover:bg-tinta/5">
              <CapaPlaylist titulo={p.title} faixas={p.mosaico ?? (p.capa ? [p.capa] : [])} capa={p.capaPropria} className="size-14" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.title}</span>
                <span className="block truncate text-sm text-[var(--ds-texto-2)]">
                  {p.curator ? `por ${p.curator} · ` : ""}
                  {p.trackCount} {p.trackCount === 1 ? "faixa" : "faixas"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
