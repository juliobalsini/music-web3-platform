import { Suspense } from "react";

import { Esqueleto } from "@/components/ds";
import { Configuracoes, type DadosConta } from "@/components/configuracoes";
import { Tela } from "@/components/ui";
import { fotoDaConta } from "@/lib/perfil/foto";
import { carregarRadio } from "@/lib/radio/queries";
import { getSessionRole } from "@/lib/session";

export const metadata = { title: "Configurações · radioOn" };

async function dadosConta(): Promise<DadosConta | null> {
  try {
    const s = await getSessionRole();
    if (!s) return null;
    const [{ data: u }, { data: p }] = await Promise.all([
      s.supabase.auth.getUser(),
      s.supabase.from("profiles").select("display_name").eq("id", s.userId).maybeSingle(),
    ]);
    const meta = (u.user?.user_metadata ?? {}) as Record<string, unknown>;
    const foto = fotoDaConta(meta, s.userId);
    const fotoPropria = !!foto?.startsWith("/");
    const nome = p?.display_name || (typeof meta.full_name === "string" ? meta.full_name : null);
    return { id: s.userId, nome, email: u.user?.email ?? null, foto, fotoPropria };
  } catch {
    return null; // sem Supabase (testes/prévias): só os ajustes do aparelho
  }
}

/** Configurações: Reprodução e Dados valem para todos (aparelho); Conta e Privacidade só com conta. */
async function Conteudo() {
  // Amostra do equalizador: a faixa "No ar" (ou a 1ª do catálogo) toca um trecho se nada estiver tocando.
  const [conta, radio] = await Promise.all([dadosConta(), carregarRadio()]);
  return <Configuracoes conta={conta} amostra={radio.noAr?.faixa ?? radio.faixas[0] ?? null} />;
}

export default function AjustesPage() {
  return (
    <Tela>
      <h1 className="text-2xl font-semibold text-balance">Configurações</h1>
      <Suspense
        fallback={
          <div aria-busy="true" className="flex flex-col gap-3">
            <Esqueleto className="h-6 w-32" />
            <Esqueleto className="h-48 w-full" />
          </div>
        }
      >
        <Conteudo />
      </Suspense>
    </Tela>
  );
}
