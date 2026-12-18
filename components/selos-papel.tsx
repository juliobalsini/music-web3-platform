import { HeadphonesIcon, MicrophoneStageIcon, PlaylistIcon } from "@phosphor-icons/react/ssr";

import { ChipStatus } from "@/components/ds";
import { ROTULO_PAPEL, type Papel } from "@/lib/identidade/papeis";

const ICONE: Record<Papel, typeof HeadphonesIcon> = { ouvinte: HeadphonesIcon, playlister: PlaylistIcon, artista: MicrophoneStageIcon };

/**
 * Selos dos papéis conquistados (#398), no próprio perfil e no público. O texto carrega o significado; o ícone reforça.
 * "Ouvinte" não vira selo (#445: todo mundo ouve); só Artista e Playlister (e futuras conquistas).
 */
export function SelosPapel({ papeis: todos, className = "flex flex-wrap gap-1.5" }: { papeis: readonly Papel[]; className?: string }) {
  const papeis = todos.filter((p) => p !== "ouvinte");
  if (papeis.length === 0) return null;
  return (
    <ul aria-label="Selos" className={className}>
      {papeis.map((p) => {
        const Icone = ICONE[p];
        return (
          <li key={p} data-testid={`selo-${p}`}>
            <ChipStatus tom="destaque" icone={<Icone weight="fill" className="size-3.5" aria-hidden="true" />}>
              {ROTULO_PAPEL[p]}
            </ChipStatus>
          </li>
        );
      })}
    </ul>
  );
}
