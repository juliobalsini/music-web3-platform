import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { DiagnosticoCliente, Lista } from "@/components/diagnostico-cliente";
import { Tela } from "@/components/ui";
import { temCookieDeSessao } from "@/lib/auth/renovar";
import { diagnosticarPlaylist } from "@/lib/playlists/diagnostico";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Diagnóstico · radioOn", robots: { index: false } };

/** Minutos até o access token expirar, lido do cookie (só o campo `expires_at`; o token nunca é exibido). */
async function minutosAteExpirar(): Promise<string> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const exp = data.session?.expires_at;
    return exp ? String(Math.round((exp * 1000 - Date.now()) / 60000)) : "sem sessão";
  } catch {
    return "erro";
  }
}

async function Servidor() {
  const h = await headers();
  const proxyRodou = h.get("x-radioon-proxy") === "1";
  const cookie = await temCookieDeSessao();
  let getUser = "ok";
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) getUser = `erro: ${error.status ?? error.name}`;
    else if (!data.user) getUser = "sem usuário";
  } catch {
    getUser = "exceção";
  }
  const minutos = await minutosAteExpirar();
  return (
    <Lista
      titulo="Servidor"
      linhas={[
        ["Proxy rodou nesta requisição", proxyRodou ? "sim" : "não"],
        ["Cookie de sessão presente", cookie ? "sim" : "não"],
        ["getUser no servidor", getUser],
        ["Minutos até o token expirar", minutos],
      ]}
    />
  );
}

async function Playlist({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const id = typeof sp.playlist === "string" ? sp.playlist : null;
  if (!id) return null;
  const passos = await diagnosticarPlaylist(id).catch(() => null);
  return <Lista titulo="Playlist (só para o dono logado)" linhas={passos ?? [["acesso", "entre na sua conta e use um id válido"]]} />;
}

export default function DiagnosticoPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Tela>
      <h1 className="text-2xl font-semibold text-balance">Diagnóstico</h1>
      <p className="text-sm text-[var(--ds-texto-2)] text-pretty">Sem e-mail, token ou identificador. Pode mandar o print.</p>
      <Suspense>
        <Servidor />
      </Suspense>
      <Suspense>
        <Playlist searchParams={searchParams} />
      </Suspense>
      <DiagnosticoCliente />
    </Tela>
  );
}
