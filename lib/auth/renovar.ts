import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/** Há cookie de sessão do Supabase (`sb-…-auth-token`, inclusive em pedaços)? Só o nome; o valor nunca é lido. */
export async function temCookieDeSessao(): Promise<boolean> {
  return (await cookies()).getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
}

/**
 * Para páginas que viram "não achei" quando a sessão expirou: com cookie de sessão e sem `?r=1`, passa pela rota
 * que renova (grava cookie) e volta com `?r=1` (evita loop). Server Components não gravam cookies (#317).
 */
export async function renovarSessaoOuSegue(caminho: string, jaTentou: boolean): Promise<void> {
  if (jaTentou || !(await temCookieDeSessao())) return;
  const volta = `${caminho}${caminho.includes("?") ? "&" : "?"}r=1`;
  redirect(`/auth/renovar?next=${encodeURIComponent(volta)}`);
}
