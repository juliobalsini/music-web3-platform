import { cookies } from "next/headers";

/**
 * Navegação v3 (#475): Rádio | Explorar | ＋ | Vibes | Você, ligada para todos desde a fatia 3. O cookie `radioon_nav3=0`
 * volta à barra anterior (reversão rápida e E2E legados); qualquer outro valor, ou nenhum, mantém a v3.
 */
export async function nav3Ativa(): Promise<boolean> {
  try {
    return (await cookies()).get("radioon_nav3")?.value !== "0";
  } catch {
    return true;
  }
}
