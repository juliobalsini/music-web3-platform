"use client";

import { useEffect, useState } from "react";

import { Ajuda } from "@/components/ds/interativos";
import { carregarGis } from "@/components/google-gis";
import { COOKIE_TESTE_GIS, loginGisLigado, origemGoogleAutorizada } from "@/lib/auth/google";
import { lerPausasLocais, type PausaLocal } from "@/lib/rum/pausas";

type Linha = [string, string];

function navegador(): string {
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Messenger|TikTok/i.test(ua)) return "in-app";
  if (/; wv\)|WebView/i.test(ua)) return "WebView";
  if (/SamsungBrowser/i.test(ua)) return "Samsung";
  if (/Firefox/i.test(ua)) return "Firefox";
  if (/Edg\//i.test(ua)) return "Edge";
  if (/Chrome|CriOS/i.test(ua)) return "Chrome";
  if (/Safari/i.test(ua)) return "Safari";
  return "outro";
}

/** Lado do aparelho do /diagnostico: só sim/não e nomes genéricos, nada pessoal. */
export function DiagnosticoCliente() {
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  useEffect(() => {
    // Tenta carregar o script do Google aqui (a página não tem o botão): "sim" só se de fato carregar.
    void carregarGis().then((g) => {
    const sn = (v: boolean) => (v ? "sim" : "não");
    let hint = false;
    try {
      hint = !!localStorage.getItem("radioon:ultimo-email");
    } catch {
      /* sem armazenamento */
    }
    const gis = !!g;
    const teste = document.cookie.split("; ").includes(`${COOKIE_TESTE_GIS}=1`);
    const autorizada = teste || origemGoogleAutorizada(location.origin);
    const oficial = loginGisLigado() && autorizada && gis;
    setLinhas([
      ["PWA instalado (standalone)", sn(window.matchMedia("(display-mode: standalone)").matches)],
      ["Navegador", navegador()],
      ["Script do Google (GIS) carregou", sn(gis)],
      ["Origem autorizada no Google", sn(autorizada)],
      ["FedCM disponível", sn("IdentityCredential" in window)],
      ["Google no toque", oficial ? "gaveta de contas (prompt)" : "redirecionamento"],
      ["E-mail lembrado no aparelho", sn(hint)],
    ]);
    });
  }, []);
  return <Lista titulo="Aparelho" linhas={linhas ?? [["Lendo…", ""]]} />;
}

const MOTIVO: Record<PausaLocal["motivo"], string> = {
  meio: "parou no meio",
  "sem-url": "troca esperou a rede",
  "play-recusado": "troca recusada",
};
const CTX: Record<PausaLocal["ctx"], string> = {
  running: "som ativo",
  suspended: "som suspenso",
  interrupted: "som interrompido",
  closed: "som fechado",
  "sem-grafo": "direto",
};

/** Pausas que o ouvinte não pediu, gravadas neste aparelho (#385): a rádio parou com a tela apagada? */
export function PausasCliente() {
  const [pausas, setPausas] = useState<PausaLocal[] | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o armazenamento do aparelho só existe no navegador
    setPausas(lerPausasLocais());
  }, []);
  if (pausas === null) return null;
  const linhas: Linha[] = pausas.length
    ? pausas.map((p) => [
        new Date(p.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
        `${MOTIVO[p.motivo]} · ${p.vis === "hidden" ? "tela apagada" : "tela acesa"} · ${CTX[p.ctx]}`,
      ])
    : [["Nenhuma", "a rádio não parou sozinha"]];
  return (
    <>
      <Lista titulo="Pausas sem toque (este aparelho)" linhas={linhas} />
      {pausas.some((p) => p.vis === "hidden") ? (
        <Ajuda titulo="A rádio parou com a tela apagada?">
          No Android: Configurações › Apps › Chrome (ou radioOn) › Bateria › Sem restrições. Assim o aparelho não pausa
          o navegador enquanto a tela está apagada.
        </Ajuda>
      ) : null}
    </>
  );
}

export function Lista({ titulo, linhas }: { titulo: string; linhas: Linha[] }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <dl className="flex flex-col divide-y divide-[var(--ds-borda)] rounded-lg bg-tinta/10">
        {linhas.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-4 py-3">
            <dt className="text-sm text-[var(--ds-texto-2)]">{k}</dt>
            <dd className="text-sm font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
