import "server-only";

import { cookies } from "next/headers";

import { demoAtivo } from "@/lib/radio/demo";

/**
 * Envio em etapas no E2E (#386): a prévia não tem conta de teste. Só fora de produção, com o cookie de teste
 * `radioon_demo_envio=1`, /enviar abre o formulário como artista "Artista de teste"; as rotas de envio são simuladas pelo
 * próprio Playwright (page.route), nada chega ao banco nem ao bucket. Em produção `demoAtivo()` é falso.
 */
export const COOKIE_DEMO_ENVIO = "radioon_demo_envio";

export async function envioDemo(): Promise<boolean> {
  return demoAtivo() && (await cookies()).get(COOKIE_DEMO_ENVIO)?.value === "1";
}
