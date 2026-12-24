import type { BrowserContext, TestType } from "@playwright/test";

/**
 * #475 fatia 3: a Navegação v3 é o padrão. Os specs abaixo cobrem a barra anterior (menu ☰, aba Biblioteca, stories no
 * Explorar), que segue viva como reversão pelo cookie `radioon_nav3=0`. Migrar cada um para a v3 é trabalho seguinte.
 */
export const cookieNavLegada = (baseURL: string) => ({ name: "radioon_nav3", value: "0", url: baseURL });

export async function ligarNavLegada(context: BrowserContext, baseURL: string) {
  await context.addCookies([cookieNavLegada(baseURL)]);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- aceita o `test` de qualquer spec
export function usarNavLegada(test: TestType<any, any>) {
  test.beforeEach(async ({ context, baseURL }) => ligarNavLegada(context, baseURL!));
}
