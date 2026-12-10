import { createClient } from "@/lib/supabase/server";

/**
 * Troca o token de ID do Google por sessão (cookies). Sessão anônima: tenta vincular o Google a ela (mesmo id, pontos
 * ficam); se a conta Google já existe, entra nela. Usado pela gaveta (server action) e pelo retorno próprio (#365).
 */
export async function entrarComTokenGoogle(token: string, nonce: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: atual } = await supabase.auth.getUser();
  const credenciais = { provider: "google", token, nonce };
  if (atual.user?.is_anonymous) {
    const { error } = await supabase.auth.linkIdentity(credenciais);
    if (!error) return true;
  }
  const { error } = await supabase.auth.signInWithIdToken(credenciais);
  return !error;
}
