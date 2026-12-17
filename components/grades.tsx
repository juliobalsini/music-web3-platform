import Link from "next/link";

import { Capa } from "@/components/capa";
import type { AlbumResumo } from "@/lib/radio/rules";

/** Álbuns e EPs (no Explorar desde a #432): grade com capa, artista e ano. */
export function GradeAlbuns({ lista }: { lista: AlbumResumo[] }) {
  return (
    <section id="albuns" aria-label="Álbuns e EPs" className="flex scroll-mt-20 flex-col gap-2">
      <h2 className="text-lg font-bold">Álbuns e EPs</h2>
      <ul className="grid grid-cols-2 gap-3">
        {lista.map((a) => (
          <li key={a.id}>
            <Link href={`/album/${a.id}`} className="flex flex-col gap-1.5 rounded-xl">
              <Capa id={a.faixas[0].id} title={a.title} hasCover={a.faixas[0].hasCover} className="aspect-square w-full !rounded-xl" />
              <span className="line-clamp-2 text-sm font-semibold leading-tight">{a.title}</span>
              <span className="truncate text-xs text-tinta/70">
                {a.artistName} · {new Date(a.createdAt).getUTCFullYear()}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
