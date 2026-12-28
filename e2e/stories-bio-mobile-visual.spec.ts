import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Issue #156 em emulação mobile (projetos "iphone" e "android"): a ordem dos stories no Explorar (nav v3).
// Dados: demonstração das prévias (Lia Norte e Maré Alta com foto; Duo Vitrola sem foto = sem story de bio;
// Lia tem 1 story postado). "Sigo a Lia" é simulado pelo cookie de teste radioon_demo_segue (só fora de produção).

/** Rótulos dos cards na ordem, só da demonstração (a prévia pode ter stories reais do banco entre eles). */
const DEMO = /radioOn|Lia Norte|Maré Alta/;
const rotulos = async (page: Page) =>
  (await page.getByRole("region", { name: "Stories", exact: true }).getByRole("button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? ""))).filter((r) => DEMO.test(r));

const LIA = "00000000-0000-4000-8000-000000000601";

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  // A tela de abertura (~1,4 s na 1ª visita) cobre a página: o print espera ela sumir.
  await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 5_000 });
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

// Testes de cards "Artistas para conhecer" na Home removidos na nav v3 (#475): a Rádio mostra bolinhas, sem cards de bio.

test("Explorar: stories abaixo da busca — postados de quem sigo, recentes, bios não vistas, bios vistas", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/explorar");
  const sec = page.getByRole("region", { name: "Stories", exact: true });
  await expect(sec).toBeVisible({ timeout: 20_000 });
  // Abaixo da busca.
  const [busca, caixa] = await Promise.all([page.getByRole("search").boundingBox(), sec.boundingBox()]);
  expect(caixa!.y).toBeGreaterThan(busca!.y);
  // Sem seguir ninguém: radioOn (boas-vindas) primeiro, postado da Lia, depois as bios (ordem sorteada por visita, #271).
  const bios = (r: string[]) => [...r.slice(0, 2), ...[...r.slice(2)].sort()];
  await expect.poll(async () => bios(await rotulos(page))).toEqual(["Ver stories de radioOn", "Ver stories de Lia Norte", "Conhecer Lia Norte", "Conhecer Maré Alta"]);
  await foto(page, "bio-04-explorar", testInfo);

  // Seguindo a Lia e com a bio dela já vista: o postado dela vem primeiro e a bio vista vai ao fim.
  await page.context().addCookies([{ name: "radioon_demo_segue", value: LIA, url: baseURL! }]);
  await sec.getByRole("button", { name: "Conhecer Lia Norte" }).click();
  await page.getByRole("dialog", { name: "Stories de Lia Norte" }).getByRole("button", { name: "Fechar stories" }).click();
  await page.reload();
  await expect(sec).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => rotulos(page)).toEqual(["Ver stories de Lia Norte", "Ver stories de radioOn", "Conhecer Maré Alta", "Conhecer Lia Norte"]);
});
