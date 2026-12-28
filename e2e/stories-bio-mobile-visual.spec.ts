import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Issue #156 em emulação mobile (projetos "iphone" e "android"): a ordem das bolinhas de stories na Rádio (nav v3).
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

test("Rádio: bolinhas de stories — postados de quem sigo, recentes, bios não vistas, bios vistas", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/");
  const sec = page.getByRole("region", { name: "Stories", exact: true });
  await expect(sec).toBeVisible({ timeout: 20_000 });
  // Sem seguir ninguém: radioOn (boas-vindas) primeiro, depois as bios (ordem sorteada por visita, #271).
  // A Rádio só mostra stories postados ao seguir; por isso não se exige o postado da Lia aqui.
  await expect.poll(async () => (await rotulos(page))[0]).toBe("Ver stories de radioOn");
  expect(await rotulos(page)).toEqual(expect.arrayContaining(["Conhecer Lia Norte", "Conhecer Maré Alta"]));
  await foto(page, "bio-04-radio", testInfo);

  // Seguindo a Lia e com a bio dela já vista: o postado dela vem primeiro e a bio vista vai ao fim.
  await page.context().addCookies([{ name: "radioon_demo_segue", value: LIA, url: baseURL! }]);
  await sec.getByRole("button", { name: "Conhecer Lia Norte" }).click();
  await page.getByRole("dialog", { name: "Stories de Lia Norte" }).getByRole("button", { name: "Fechar stories" }).click();
  await page.reload();
  await expect(sec).toBeVisible({ timeout: 20_000 });
  // Bio da Lia já vista: vai depois da bio ainda não vista (Maré Alta).
  await expect.poll(async () => {
    const r = await rotulos(page);
    return r.indexOf("Conhecer Maré Alta") >= 0 && r.indexOf("Conhecer Maré Alta") < r.indexOf("Conhecer Lia Norte");
  }).toBe(true);
});
