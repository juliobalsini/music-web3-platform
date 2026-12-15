"use client";

import { useEffect, useRef, useState } from "react";

import { entrarComGoogle, entrarComGoogleToken } from "@/app/login/actions";
import { botao, Mensagem } from "@/components/ui";
import { CopyIcon as Copy } from "@phosphor-icons/react";
import {
  configGis,
  COOKIE_TESTE_GIS,
  gerarNonce,
  GIS_SCRIPT,
  GIS_TEMPO_LIMITE_MS,
  googleClientId,
  hashNonce,
  loginGisLigado,
  origemGoogleAutorizada,
  promptFalhou,
  type MomentoGis,
} from "@/lib/auth/google";

type Gis = {
  accounts: {
    id: {
      initialize: (c: Record<string, unknown>) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
      prompt: (aoMomento?: (m: MomentoGis) => void) => void;
      cancel: () => void;
      disableAutoSelect: () => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gis;
  }
}

let carregando: Promise<Gis | null> | null = null;

/** Carrega o script do Google uma vez; `null` se falhar ou demorar (aí aparece o botão antigo). */
export function carregarGis(): Promise<Gis | null> {
  if (typeof window === "undefined" || !loginGisLigado()) return Promise.resolve(null);
  const teste = document.cookie.split("; ").includes(`${COOKIE_TESTE_GIS}=1`);
  if (!teste && !origemGoogleAutorizada(location.origin)) return Promise.resolve(null);
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  carregando ??= new Promise<Gis | null>((resolver) => {
    const s = document.createElement("script");
    s.src = GIS_SCRIPT;
    s.async = true;
    const fim = (ok: boolean) => {
      clearTimeout(t);
      resolver(ok && window.google?.accounts?.id ? window.google : null);
    };
    const t = setTimeout(() => fim(false), GIS_TEMPO_LIMITE_MS);
    s.onload = () => fim(true);
    s.onerror = () => fim(false);
    document.head.appendChild(s);
  }).then((g) => {
    if (!g) carregando = null; // permite tentar de novo noutra tela
    return g;
  });
  return carregando;
}

const CHAVE_JA_ENTROU = "radioon:gis-entrou";
const CHAVE_ULTIMO_EMAIL = "radioon:ultimo-email";

/** E-mail do token de ID do Google (só para lembrar a conta no aparelho; a verificação é do servidor). */
function emailDoToken(token: string): string | null {
  try {
    const b64 = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
    const email = (JSON.parse(atob(b64 ?? "")) as { email?: unknown }).email;
    return typeof email === "string" && email.length <= 254 ? email : null;
  } catch {
    return null;
  }
}

/** Ao sair: o Google não deve reentrar sozinho neste aparelho. */
export function esquecerEntradaAutomatica() {
  try {
    localStorage.removeItem(CHAVE_JA_ENTROU);
  } catch {
    /* sem armazenamento */
  }
  window.google?.accounts?.id?.disableAutoSelect?.();
}

/** WhatsApp, Instagram, Facebook etc. bloqueiam o login do Google; aí só abrir no navegador resolve. */
function navegadorInterno() {
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Messenger|TikTok/i.test(navigator.userAgent);
}

function AbrirNoNavegador() {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-tinta/10 p-3" data-testid="google-navegador-interno">
      <p className="text-sm text-pretty">Para entrar com Google, abra no navegador.</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            setCopiado(true);
          } catch {
            window.prompt("Copie o link:", location.href);
          }
        }}
        className="foco-claro flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-4 font-semibold text-night-900 ring-1 ring-inset ring-[var(--ds-borda)]"
      >
        <Copy className="size-5" aria-hidden="true" /> {copiado ? "Link copiado" : "Copiar link"}
      </button>
    </div>
  );
}

/** Troca o token por sessão e recarrega a tela de origem (todos os componentes leem a sessão nova). */
async function concluir(token: string, nonce: string, next: string): Promise<string | undefined> {
  const r = await entrarComGoogleToken(token, nonce, next);
  if (r.entrou) {
    try {
      localStorage.setItem(CHAVE_JA_ENTROU, "1");
      const email = emailDoToken(token);
      if (email) localStorage.setItem(CHAVE_ULTIMO_EMAIL, email);
    } catch {
      /* sem armazenamento */
    }
    window.location.assign(r.entrou);
    return undefined;
  }
  return r.erro;
}

type Nonce = { cru: string; hash: string };
async function novoNonce(): Promise<Nonce> {
  const cru = gerarNonce();
  return { cru, hash: await hashNonce(cru) };
}

function jaEntrouAqui() {
  try {
    return localStorage.getItem(CHAVE_JA_ENTROU) === "1";
  } catch {
    return false;
  }
}

/**
 * Botão "Entrar com Google" do design system (#332). Fica dentro de um `<form>` com o campo `next`.
 * No toque: com o GIS carregado, `prompt()` (FedCM) abre a gaveta com as contas do aparelho; se ela não aparecer,
 * ou sem o GIS (bloqueado, offline, flag desligada), o próprio botão envia o form: redirecionamento OAuth com
 * `prompt=select_account`. Nada abre sozinho ao carregar a tela (#309).
 */
export function BotaoGoogle({ next, rotulo = "Entrar com Google" }: { next: string; rotulo?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const gis = useRef<Gis | null>(null);
  const nonce = useRef<Nonce | null>(null);
  const redirecionar = useRef(false);
  const esperando = useRef(false);
  const [erro, setErro] = useState<string>();
  const [entrando, setEntrando] = useState(false);
  const [interno, setInterno] = useState(false);

  useEffect(() => {
    let vivo = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- userAgent só existe no navegador
    setInterno(navegadorInterno());
    void carregarGis().then(async (g) => {
      if (!vivo || !g) return;
      try {
        nonce.current = await novoNonce();
        if (vivo) gis.current = g;
      } catch {
        /* sem crypto.subtle: fica o redirecionamento */
      }
    });
    return () => {
      vivo = false;
    };
  }, []);

  /** Envia o form pelo botão, sem passar pelo GIS (o clique programático dispara o `formAction`). */
  const usarRedirecionamento = () => {
    esperando.current = false;
    redirecionar.current = true;
    ref.current?.click();
  };

  const receber = async (token: string, cru: string) => {
    esperando.current = false;
    setEntrando(true);
    setErro(undefined);
    const e = await concluir(token, cru, next);
    if (e) {
      setErro(e);
      setEntrando(false);
    }
  };

  const tocar = (ev: React.MouseEvent<HTMLButtonElement>) => {
    if (redirecionar.current) {
      redirecionar.current = false;
      return; // segue o envio do form
    }
    const g = gis.current;
    const n = nonce.current;
    // Sem GIS, ou segundo toque com a gaveta sem resposta: redirecionamento (nunca fica preso).
    if (!g || !n || esperando.current) return;
    ev.preventDefault();
    esperando.current = true;
    nonce.current = null;
    void novoNonce().then((novo) => (nonce.current = novo), () => undefined);
    try {
      g.accounts.id.initialize(
        configGis(googleClientId(), n.hash, (r) => r.credential && void receber(r.credential, n.cru), { auto_select: jaEntrouAqui() }),
      );
      g.accounts.id.prompt((m) => {
        if (promptFalhou(m)) usarRedirecionamento();
        else if (m.isSkippedMoment?.()) esperando.current = false;
      });
    } catch {
      usarRedirecionamento();
    }
  };

  if (interno) return <AbrirNoNavegador />;
  return (
    <div className="flex flex-col gap-2">
      <button
        ref={ref}
        formAction={entrarComGoogle}
        formNoValidate
        onClick={tocar}
        disabled={entrando}
        aria-busy={entrando}
        data-testid="google-entrar"
        className={`${botao} !bg-none !bg-white !text-night-900 ring-1 ring-inset ring-[var(--ds-borda)] [color-scheme:light]`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- logo estático do Google (SVG), sem otimizador */}
        <img src="/brand/google-g.svg" alt="" width={20} height={20} className="size-5" />
        {entrando ? "Entrando…" : rotulo}
      </button>
      <p role="status" className="sr-only">{entrando ? "Entrando…" : ""}</p>
      {erro && <Mensagem tipo="erro">{erro}</Mensagem>}
    </div>
  );
}
