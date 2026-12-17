import { ArrowSquareOutIcon as ExternalLink, MapPinIcon as MapPin } from "@phosphor-icons/react/ssr";

import { localDe, REDES, sobreVazio, type Sobre } from "@/lib/perfil/sobre";

const LIMITE_RESUMO = 280;

/** Bloco "Sobre" do perfil público do artista (#274): bio completa (expande ao tocar), local e links das redes. */
export function SobreArtista({
  sobre,
  localNoTopo = false,
  semRedes = false,
}: {
  sobre: Sobre;
  /** Local já mostrado na Identidade (#323). */
  localNoTopo?: boolean;
  /** Redes já mostradas como ícones no topo do perfil (#405). */
  semRedes?: boolean;
}) {
  const local = localNoTopo ? "" : localDe(sobre);
  const redes = semRedes ? [] : REDES.filter((r) => sobre.links[r.chave]);
  if (sobreVazio(sobre) || (!sobre.sobre && !local && redes.length === 0)) return null;
  const longo = (sobre.sobre?.length ?? 0) > LIMITE_RESUMO;
  return (
    <section aria-labelledby="titulo-sobre" data-testid="sobre-artista" className="flex flex-col gap-3 rounded-2xl bg-[var(--ds-surface-2)] p-4">
      <h2 id="titulo-sobre" className="text-lg font-bold">Sobre</h2>
      {sobre.sobre && (longo ? (
        <details className="group">
          <summary className="foco-claro cursor-pointer list-none rounded text-pretty whitespace-pre-line text-[var(--ds-texto)] group-open:hidden">
            {sobre.sobre.slice(0, LIMITE_RESUMO).trimEnd()}… <span className="font-semibold text-[var(--ds-destaque)]">Ler mais</span>
          </summary>
          <p className="text-pretty whitespace-pre-line text-[var(--ds-texto)]">{sobre.sobre}</p>
        </details>
      ) : (
        <p className="text-pretty whitespace-pre-line text-[var(--ds-texto)]">{sobre.sobre}</p>
      ))}
      {local && (
        <p className="flex items-center gap-2 text-sm text-[var(--ds-texto-2)]">
          <MapPin aria-hidden="true" className="size-4 shrink-0" /> {local}
        </p>
      )}
      {redes.length > 0 && (
        <ul aria-label="Redes do artista" className="flex flex-wrap gap-2">
          {redes.map((r) => (
            <li key={r.chave}>
              <a
                href={sobre.links[r.chave]}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="foco-claro inline-flex min-h-11 items-center gap-1.5 rounded-full bg-tinta/10 px-4 text-sm font-semibold hover:bg-tinta/15"
              >
                {r.rotulo}
                <ExternalLink aria-hidden="true" className="size-3.5" />
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
