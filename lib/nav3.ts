import { cookies } from "next/headers";

/**
 * Navegação v3 (#475, fatia 1: telas para o checkpoint de design). Atrás do cookie `radioon_nav3=1` até o "aprovado" do
 * Julio; sem o cookie nada muda para ninguém.
 */
export async function nav3Ativa(): Promise<boolean> {
  try {
    return (await cookies()).get("radioon_nav3")?.value === "1";
  } catch {
    return false;
  }
}
