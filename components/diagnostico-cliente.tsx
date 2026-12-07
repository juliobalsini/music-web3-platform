"use client";

import { useEffect, useState } from "react";

import { carregarGis } from "@/components/google-gis";
import { COOKIE_TESTE_GIS, loginGisLigado, origemGoogleAutorizada } from "@/lib/auth/google";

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
