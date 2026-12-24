/* eslint-disable @next/next/no-img-element -- foto de perfil (Google ou rota própria), sem otimizador (cota). */
import Link from "next/link";

import { CapaPlaylist } from "@/components/capa-playlist";
import { Prateleira, Trilho } from "@/components/ds/interativos";
import type { Pessoa } from "@/lib/playlists/vitrine";
import type { PlaylistSemana } from "@/lib/radio/queries";
import { capaGerada } from "@/lib/radio/rules";

/** Carrossel de playlists (#338): capa própria ou mosaico 2×2, nome, curador e nº de faixas. */
export function CarrosselPlaylists({ titulo, apoio, lista, testId, nivel }: { nivel?: 2 | 3; titulo: string; apoio?: string; lista: PlaylistSemana[]; testId?: string }) {
  if (lista.length === 0) return null;
  return (
    <Prateleira nivel={nivel} titulo={titulo} apoio={apoio} total={lista.length} data-testid={testId}>
      <Trilho visiveis={2}>
        {lista.map((p) => (
          <li key={p.id}>
            <Link href={`/playlist/${p.id}`} className="group flex flex-col gap-2 rounded-xl" data-testid="cartao-playlist">
              <CapaPlaylist titulo={p.title} faixas={p.mosaico ?? (p.capa ? [p.capa] : [])} capa={p.capaPropria} className="aspect-square w-full" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold group-hover:underline">{p.title}</span>
                <span className="flex gap-1 text-sm text-[var(--ds-texto-2)]">
                  {p.curator && <span className="min-w-0 truncate">{p.curator} ·</span>}
                  <span className="shrink-0 tabular-nums">{p.trackCount} {p.trackCount === 1 ? "faixa" : "faixas"}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}

/** "Quem faz a radioOn" (#338): artistas e playlisters lado a lado, com a foto real do perfil (ou a inicial). */
export function QuemFaz({ lista, fotos }: { lista: Pessoa[]; fotos: Map<string, string> }) {
  if (lista.length === 0) return null;
  return (
    <Prateleira titulo="Quem faz a radioOn" total={lista.length} data-testid="quem-faz">
      <Trilho visiveis={4}>
        {lista.map((p) => {
          const foto = fotos.get(p.id);
          return (
            <li key={p.id}>
              <Link href={`/perfil/${p.id}`} className="flex flex-col items-center gap-1 rounded-lg py-1 text-center">
                {foto ? (
                  <img src={foto} alt="" width={64} height={64} loading="lazy" referrerPolicy="no-referrer" className="size-16 rounded-full bg-[var(--ds-surface-2)] object-cover" data-testid="foto-pessoa" />
                ) : (
                  <span
                    aria-hidden="true"
                    style={{ background: capaGerada(p.nome).fundo }}
                    className="flex size-16 items-center justify-center rounded-full text-2xl font-bold text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]"
                  >
                    {p.nome.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="w-full truncate text-sm font-semibold">{p.nome}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.papel === "artista" ? "bg-[var(--ds-destaque)] text-[var(--ds-sobre-destaque)]" : "bg-[var(--ds-surface-2)] text-[var(--ds-texto)]"}`}>
                  {p.papel === "artista" ? "Artista" : "Playlister"}
                </span>
              </Link>
            </li>
          );
        })}
      </Trilho>
    </Prateleira>
  );
}
