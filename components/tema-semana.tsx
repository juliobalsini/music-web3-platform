import { BookmarkSimpleIcon as Bookmark, CalendarHeartIcon as CalendarHeart, TrophyIcon as Trophy } from "@phosphor-icons/react/ssr";
import { Trilho } from "@/components/ds/interativos";
import Link from "next/link";

import { Capa, CapaArte } from "@/components/capa";
import { secaoVisivel, vezes } from "@/lib/playlists/hub";
import type { Tema } from "@/lib/playlists/tema";
import type { Hub, PlaylistSemana } from "@/lib/radio/queries";

/** Faixa do tema: título grande do tema e a chamada (usada no hub e no editor). */
export function BannerTema({ tema, children }: { tema: Tema; children?: React.ReactNode }) {
  return (
    <div
      data-testid="banner-tema"
      className="relative overflow-hidden rounded-[var(--ds-raio)] bg-fundo-2 px-4 py-4 shadow-[0_2px_10px_rgb(0_0_0/0.25)]"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-brand/25 blur-2xl" />
      <div className="relative flex items-start gap-3">
        <CalendarHeart className="mt-1 size-6 shrink-0 text-brand" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-bold leading-tight text-balance">{tema.titulo}</p>
          <p className="mt-1 text-sm text-[var(--ds-texto-2)] text-pretty">{tema.chamada}</p>
        </div>
      </div>
      {children && <div className="relative mt-3">{children}</div>}
    </div>
  );
}

function CartaoPlaylist({ p, apoio }: { p: PlaylistSemana; apoio: React.ReactNode }) {
  return (
    <Link href={`/playlist/${p.id}`} className="flex flex-col gap-1.5 rounded-xl">
      {p.capa ? (
        <Capa id={p.capa.id} title={p.title} hasCover={p.capa.hasCover} className="aspect-square w-full !rounded-xl" />
      ) : (
        <CapaArte title={p.title} className="aspect-square w-full !rounded-xl" />
      )}
      <span className="line-clamp-2 text-sm font-semibold leading-tight">{p.title}</span>
      <span className="flex items-center gap-1 truncate text-xs text-[var(--ds-texto-2)] tabular-nums">{apoio}</span>
    </Link>
  );
}

/**
 * Tema da semana no hub: seção comum (sem convite para criar; criar fica no editor e em Criar).
 * Aparece só se houver playlists publicadas com o tema, ou destaques do tema anterior.
 */
export function TemaDaSemana({ tema }: { tema: Hub["tema"] }) {
  const marcadas = secaoVisivel(tema.marcadas);
  if (!marcadas && tema.destaques.length === 0) return null;
  return (
    <section aria-labelledby="hub-tema" data-testid="hub-tema" className="flex flex-col gap-3">
      <h2 id="hub-tema" className="text-lg font-bold">Tema da semana: {tema.atual.titulo}</h2>
      {marcadas && (
        <Trilho visiveis={2} aria-label="Playlists com o tema">
          {tema.marcadas.map((p) => (
            <li key={p.id} className="snap-start">
              <CartaoPlaylist p={p} apoio={<span className="truncate">{p.curator ?? "Playlist"}</span>} />
            </li>
          ))}
        </Trilho>
      )}
      {tema.destaques.length > 0 && (
        <div className="flex flex-col gap-2" data-testid="tema-destaques">
          <h3 className="flex items-center gap-1.5 font-semibold">
            <Trophy className="size-4 text-brand" aria-hidden="true" /> Destaques do tema passado
          </h3>
          <Trilho visiveis={2}>
            {tema.destaques.map((p) => (
              <li key={p.id} className="snap-start">
                <CartaoPlaylist
                  p={p}
                  apoio={
                    <>
                      <Bookmark className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{vezes(p.salvos, "salvamento", "salvamentos")}</span>
                    </>
                  }
                />
              </li>
            ))}
          </Trilho>
        </div>
      )}
    </section>
  );
}
