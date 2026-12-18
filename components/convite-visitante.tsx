import { BookmarkSimpleIcon as Bookmark, HeadphonesIcon as Headphones, ShareNetworkIcon as Share2, UserPlusIcon as UserPlus } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { entrarComGoogle } from "@/app/login/actions";
import { BotaoGoogle } from "@/components/google-gis";
import { Logo } from "@/components/logo";

const beneficios = [
  { Icone: Headphones, titulo: "Seu som guardado", texto: "Curtidas e histórico salvos na sua conta." },
  { Icone: UserPlus, titulo: "Seguir artistas", texto: "Acompanhe quem você descobriu." },
  { Icone: Bookmark, titulo: "Salvar playlists", texto: "Guarde as seleções que você gosta." },
  { Icone: Share2, titulo: "Compartilhar", texto: "Mande uma faixa ou playlist para um amigo." },
] as const;

/** Convite do Perfil para visitante: benefícios em cartões e botão Entrar com Google. */
export function ConviteVisitante({ compacto = false, destino = "/" }: { compacto?: boolean; destino?: string }) {
  return (
    <section aria-label="Entre na radioOn" className="flex flex-col items-center gap-5 text-center">
      {!compacto && <Logo className="h-28 w-auto" />}
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-balance">{compacto ? "Sua escuta está só neste aparelho" : "Entre para fazer parte"}</h2>
        <p className="text-tinta/70 text-pretty">Ouvir é livre. Com uma conta, nada se perde.</p>
      </div>
      <ul className="grid w-full gap-2">
        {beneficios.map(({ Icone, titulo, texto }) => (
          <li key={titulo} className="flex items-center gap-3 rounded-xl bg-tinta/10 px-4 py-3 text-left">
            <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-sobre-destaque">
              <Icone className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col">
              <span className="font-semibold">{titulo}</span>
              <span className="text-sm text-tinta/70">{texto}</span>
            </span>
          </li>
        ))}
      </ul>
      <form action={entrarComGoogle} className="flex w-full flex-col gap-2">
        <input type="hidden" name="next" value={destino} />
        <BotaoGoogle next={destino} />
        <Link href={destino === "/" ? "/entrar" : `/entrar?next=${encodeURIComponent(destino)}`} className="flex min-h-11 items-center justify-center text-sm font-semibold text-brand underline underline-offset-2">
          Prefiro entrar por e-mail
        </Link>
      </form>
    </section>
  );
}
