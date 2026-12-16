import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";

import { DiagnosticoCliente, Lista, PausasCliente } from "@/components/diagnostico-cliente";
import { Ajuda } from "@/components/ds/interativos";
import { Tela } from "@/components/ui";
import { temCookieDeSessao } from "@/lib/auth/renovar";
import { diagnosticarPlaylist } from "@/lib/playlists/diagnostico";
import { textoPar, type LinhaResumo } from "@/lib/rum/rules";
import { lerResumoRum } from "@/lib/rum/queries";
import { createAdminClient } from "@/lib/supabase/admin";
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

const linhaRum = (r: LinhaResumo): [string, string] => [
  `${r.grupo} · ${r.n}`,
  `Resposta ${textoPar(r.ttfb)} · Som ${textoPar(r.som)}`,
];

/** Desempenho real (RUM, #354): mediana / p75 dos últimos 30 dias, por país e por rota. Sem dado pessoal. */
async function Desempenho() {
  const r = await lerResumoRum();
  if (!r || r.total === 0) return <Lista titulo="Desempenho real (30 dias)" linhas={[["Amostras", r ? "0" : "indisponível"]]} />;
  return (
    <>
      <Lista titulo="Desempenho por país (30 dias)" linhas={r.porPais.map(linhaRum)} />
      <Lista titulo="Desempenho por tela (30 dias)" linhas={r.porRota.map(linhaRum)} />
      <Ajuda titulo="Como ler">
        Metade das visitas fica abaixo do 1º número (mediana) e 3 em 4 abaixo do 2º (p75). Resposta: até o servidor começar a
        responder. Som: do toque no play até tocar. O número depois do país é o de visitas medidas.
      </Ajuda>
    </>
  );
}

/** Interesse em Recompensas (#404): só o total (service_role; ninguém lê a lista pelo app). */
async function Recompensas() {
  let total = "indisponível";
  try {
    const { count, error } = await createAdminClient().from("recompensas_interesse").select("user_id", { count: "exact", head: true });
    if (!error && count !== null) total = count.toLocaleString("pt-BR");
  } catch {
    /* sem service_role (prévias/testes) */
  }
  return <Lista titulo="Recompensas" linhas={[["Querem participar", total]]} />;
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
      <PausasCliente />
      <Suspense>
        <Desempenho />
      </Suspense>
      <Suspense>
        <Recompensas />
      </Suspense>
    </Tela>
  );
}
