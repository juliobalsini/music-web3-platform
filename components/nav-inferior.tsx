"use client";

import { CompassIcon as Compass, BooksIcon as Library, PlaylistIcon as ListMusic, ChatCircleIcon as MessageCircle, PlusIcon as Plus, RadioIcon as Radio, UploadSimpleIcon as Upload, XIcon as X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { LinkConta } from "@/components/login-contextual";

const abas = [
  { href: "/", label: "Rádio", Icone: Radio },
  { href: "/explorar", label: "Explorar", Icone: Compass },
  { href: "/biblioteca", label: "Biblioteca", Icone: Library },
] as const;

// #507: só ícone + palavra, sem texto de apoio (a linha "o que você se torna" da #445 saiu).
const criar: readonly { href: string; label: string; Icone: typeof Upload; motivo: string }[] = [
  { href: "/enviar", label: "Música", Icone: Upload, motivo: "Entre para enviar sua música." },
  { href: "/playlist/nova", label: "Playlist", Icone: ListMusic, motivo: "Entre para criar e publicar suas playlists." },
  { href: "/stories/novo", label: "Story", Icone: MessageCircle, motivo: "Entre para publicar stories." },
];

export const aba = "flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-semibold";

/** Campo de texto focado dentro de `[data-nav-teclado]` num aparelho de toque: o teclado virtual está aberto. */
export function tecladoAberto(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || !el.closest("[data-nav-teclado]")) return false;
  const editavel = el instanceof HTMLTextAreaElement || el.isContentEditable || (el instanceof HTMLInputElement && !["checkbox", "radio", "range", "button", "submit", "file", "color"].includes(el.type));
  return editavel && window.matchMedia("(pointer: coarse)").matches;
}
/**
 * Ao sair do campo, a navegação só volta depois de 300 ms: o toque que fechou o teclado (ex.: em "Adicionar") termina
 * antes de o rodapé subir, senão o botão foge do dedo e o clique se perde.
 */
export function assinarFoco(aviso: () => void) {
  let t: ReturnType<typeof setTimeout> | undefined;
  const mudou = () => {
    clearTimeout(t);
    if (tecladoAberto()) aviso();
    else t = setTimeout(aviso, 300);
  };
  document.addEventListener("focusin", mudou);
  document.addEventListener("focusout", mudou);
  return () => {
    clearTimeout(t);
    document.removeEventListener("focusin", mudou);
    document.removeEventListener("focusout", mudou);
  };
}

/** Telas de fluxo com rodapé próprio (Voltar/Continuar): a navegação sai de cena (#386). */
export const SEM_NAV = ["/enviar"];

/** Folha "Criar" (Música, Playlist, Story): abre pela aba ＋ (#404, #475). */
export function FolhaCriar({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  if (!aberto) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Criar" className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={() => fechar()}>
          <div className="mx-auto flex w-full max-w-md flex-col gap-1 rounded-t-2xl bg-fundo-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-base font-bold">Criar</h2>
              <button type="button" onClick={() => fechar()} aria-label="Fechar" className="flex size-11 items-center justify-center rounded-full hover:bg-tinta/10">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {criar.map(({ href, label, Icone, motivo }) => (
              <LinkConta key={href} href={href} motivo={motivo} onClick={() => fechar()} className="flex min-h-12 items-center gap-3 rounded-lg px-3 py-1.5 font-semibold hover:bg-tinta/10">
                <Icone className="size-6 shrink-0 text-brand" aria-hidden="true" />
                {label}
              </LinkConta>
            ))}
          </div>
        </div>
  );
}

/** Navegação inferior de 4 abas (Rádio, Explorar, Biblioteca, Criar); "Criar" abre um painel inferior. */
export function NavInferior() {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  const teclado = useSyncExternalStore(assinarFoco, tecladoAberto, () => false);
  const oculta = teclado || SEM_NAV.some((p) => caminho === p || caminho.startsWith(`${p}/`));
  useEffect(() => {
    // `--nav-h` (globals.css) zera: rodapés fixos e o mini player descem até a borda.
    document.documentElement.toggleAttribute("data-nav-oculta", oculta);
    return () => document.documentElement.removeAttribute("data-nav-oculta");
  }, [oculta]);
  return (
    <>
      <FolhaCriar aberto={aberto} fechar={() => setAberto(false)} />
      <nav
        aria-label="Principal"
        hidden={oculta}
        data-testid="nav-inferior"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-tinta/10 bg-fundo pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-4">
          {abas.map(({ href, label, Icone }) => {
            const ativa = href === "/" ? caminho === "/" : caminho.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={ativa ? "page" : undefined}
                  className={`${aba} ${ativa ? "text-brand" : "text-tinta/70 hover:text-tinta"}`}
                >
                  <Icone className="size-6" weight={ativa ? "fill" : "regular"} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setAberto(true)} aria-haspopup="dialog" className={`${aba} text-tinta/70 hover:text-tinta`}>
              <Plus className="size-6" aria-hidden="true" />
              Criar
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
