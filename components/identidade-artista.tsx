import { MapPinIcon as MapPin } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { ChipStatus } from "@/components/ds";

/**
 * Identidade do artista (#323), logo abaixo das ações do perfil público: frase da bio, chips de gêneros e moods,
 * "Soa como" (referência que é artista da radioOn vira link) e cidade/país. Sem dados, não ocupa espaço.
 */
export function IdentidadeArtista({
  frase,
  generos,
  moods,
  soaComo,
  local,
}: {
  frase: string | null;
  generos: string[];
  moods: string[];
  soaComo: { nome: string; id: string | null }[];
  local: string;
}) {
  if (!frase && generos.length === 0 && moods.length === 0 && soaComo.length === 0 && !local) return null;
  return (
    <section aria-label="Identidade do artista" data-testid="identidade-artista" className="flex flex-col gap-3">
      {frase && <p data-testid="bio-publica" className="text-pretty text-lg leading-snug text-[var(--ds-texto)]">{frase}</p>}
      {(generos.length > 0 || moods.length > 0) && (
        <ul aria-label="Gêneros e moods" className="flex flex-wrap gap-1.5">
          {generos.map((g) => <li key={`g-${g}`}><ChipStatus tom="destaque">{g}</ChipStatus></li>)}
          {moods.map((m) => <li key={`m-${m}`} data-testid="mood-publico"><ChipStatus>{m}</ChipStatus></li>)}
        </ul>
      )}
      {soaComo.length > 0 && (
        <p data-testid="soa-como" className="text-pretty text-sm text-[var(--ds-texto-2)]">
          <span className="font-semibold text-[var(--ds-texto)]">Soa como </span>
          {soaComo.map((r, i) => (
            <span key={r.nome} translate="no">
              {i > 0 && ", "}
              {r.id ? (
                <Link href={`/perfil/${r.id}`} className="foco-claro rounded font-semibold text-[var(--ds-destaque)] underline-offset-2 hover:underline">{r.nome}</Link>
              ) : (
                r.nome
              )}
            </span>
          ))}
        </p>
      )}
      {local && (
        <p className="flex items-center gap-1.5 text-sm text-[var(--ds-texto-2)]">
          <MapPin aria-hidden="true" className="size-4 shrink-0" /> {local}
        </p>
      )}
    </section>
  );
}
