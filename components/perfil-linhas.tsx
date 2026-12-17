/* eslint-disable @next/next/no-img-element -- fotos de perfil (Google ou rota própria), sem otimizador (cota). */
import {
  GlobeIcon as Globe,
  InstagramLogoIcon as Instagram,
  SoundcloudLogoIcon as Soundcloud,
  SpotifyLogoIcon as Spotify,
  TiktokLogoIcon as Tiktok,
  YoutubeLogoIcon as Youtube,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { SVGProps } from "react";

import { CapaArte } from "@/components/capa";
import { Prateleira, Trilho } from "@/components/ds/interativos";
import { ROTULO_REDE, type LinkPerfil, type RedeLink } from "@/lib/perfil/links";
import type { PessoaLinha } from "@/lib/perfil/publico";

/** Peças do perfil público v2 (#405): linhas de fotos redondas e ícones grandes das redes. */

/** Bandcamp não existe no Phosphor: forma da marca (Simple Icons, CC0) no mesmo tamanho dos outros ícones. */
function Bandcamp(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M0 18.75l7.437-13.5H24l-7.438 13.5H0z" />
    </svg>
  );
}

const ICONE = { instagram: Instagram, youtube: Youtube, spotify: Spotify, tiktok: Tiktok, soundcloud: Soundcloud, bandcamp: Bandcamp, site: Globe } as const;

export function IconeRede({ rede, className }: { rede: RedeLink; className: string }) {
  const I = ICONE[rede];
  return <I aria-hidden="true" className={className} />;
}

/** Ícones grandes das redes (só leitura); some sem links. */
export function LinksRedes({ links }: { links: LinkPerfil[] }) {
  if (links.length === 0) return null;
  return (
    <ul aria-label="Redes" className="flex flex-wrap gap-2" data-testid="links-perfil">
      {links.map((l) => (
        <li key={l.url}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            aria-label={`${ROTULO_REDE[l.rede]}: ${l.rotulo} (abre em nova aba)`}
            className="foco-claro flex size-12 items-center justify-center rounded-full bg-[var(--ds-surface)] text-[var(--ds-texto)] transition-colors hover:bg-[var(--ds-surface-2)]"
          >
            <IconeRede rede={l.rede} className="size-6" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Linha de fotos redondas com o nome embaixo, cada uma leva ao perfil. Sem pessoas, some. */
export function LinhaPessoas({ titulo, pessoas, testId }: { titulo: string; pessoas: PessoaLinha[]; testId?: string }) {
  if (pessoas.length === 0) return null;
  return (
    <Prateleira titulo={titulo} total={pessoas.length} data-testid={testId}>
      <Trilho>
        {pessoas.map((p) => (
          <li key={p.id} className="w-20 shrink-0 snap-start">
            <Link href={`/perfil/${p.id}`} className="foco-claro flex flex-col items-center gap-1.5 rounded-xl text-center">
              {p.foto ? (
                <img src={p.foto} alt="" width={80} height={80} referrerPolicy="no-referrer" className="size-20 rounded-full bg-[var(--ds-surface-2)] object-cover" />
              ) : (
                <CapaArte title={p.nome} redonda className="size-20" />
              )}
              <span translate="no" className="w-full truncate text-xs font-semibold">{p.nome}</span>
              {p.apoio && <span className="-mt-1 text-xs font-bold text-[var(--ds-destaque)] tabular-nums">{p.apoio}</span>}
            </Link>
          </li>
        ))}
      </Trilho>
    </Prateleira>
  );
}
