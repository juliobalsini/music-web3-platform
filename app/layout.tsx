import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { Abertura } from "@/components/abertura";
import { Aparencia, SCRIPT_APARENCIA } from "@/components/aparencia";
import { Cabecalho } from "@/components/cabecalho";
import { LoginContextualProvider } from "@/components/login-contextual";
import { MiniPlayer } from "@/components/mini-player";
import { Navegacao } from "@/components/navegacao";
import { PlayerProvider } from "@/components/player-provider";
import { Rum } from "@/components/rum";
import { RegistrarSW } from "@/components/registrar-sw";
import { SCRIPT_ABERTURA } from "@/lib/abertura";
import { resolverAudioBaseUrl } from "@/lib/audio/base-url";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Só o campo do código de login usa a mono: não pré-carregar em toda página (menos 1 WOFF no caminho crítico).
  preload: false,
});

// Base dos links absolutos (Open Graph). Em produção (Cloudflare Workers; sobrescrita `NEXT_PUBLIC_SITE_URL`); local, localhost.
const PRODUCAO = "https://radioon.radioon.workers.dev";
const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || (process.env.NODE_ENV === "production" ? PRODUCAO : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: "radioOn",
  description: "Música para os melhores ouvintes.",
};

export const viewport: Viewport = {
  themeColor: "#00112a",
};

/** Origem do proxy de áudio: conexão aberta já no carregamento, para o primeiro som não esperar DNS + TLS (#354). */
const ORIGEM_AUDIO = (() => {
  try {
    const base = resolverAudioBaseUrl(process.env.NEXT_PUBLIC_AUDIO_BASE_URL);
    return base ? new URL(base).origin : null;
  } catch {
    return null;
  }
})();

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // A aparência (tema, destaque, texto maior, animações) marca <html> antes da hidratação.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APARENCIA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_ABERTURA }} />
        {ORIGEM_AUDIO && <link rel="preconnect" href={ORIGEM_AUDIO} crossOrigin="anonymous" />}
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <RegistrarSW />
        <Rum />
        <Aparencia />
        <PlayerProvider>
          <LoginContextualProvider>
          <Abertura />
          <Cabecalho />
          <div className="flex flex-1 flex-col pb-[calc(var(--nav-h)+5.5rem+env(safe-area-inset-bottom))]">{children}</div>
          <MiniPlayer />
          <Suspense>
            <Navegacao />
          </Suspense>
          </LoginContextualProvider>
        </PlayerProvider>
      </body>
    </html>
  );
}
