import { expect, test, type Page } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// #433: carrossel de conexões do menu nunca vazio sem motivo. Conta nova vê "Para conhecer" (perfis de teste, nunca
// simulados em produção); quem tem conexões as vê primeiro; sem outros perfis, a linha não existe.

async function abrirMenu(page: Page, baseURL: string, cookies: Record<string, string>) {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies(Object.entries(cookies).map(([name, value]) => ({ name, value, url: baseURL })));
  await page.goto("/biblioteca");
  const botao = page.getByTestId("menu-abrir");
  await expect(page.getByTestId("menu-avatar")).toBeVisible({ timeout: 20_000 });
  // A busca sai no toque (pointerdown), antes de a gaveta abrir.
  const pedido = page.waitForRequest((r) => r.url().endsWith("/api/conexoes"));
  await botao.dispatchEvent("pointerdown");
  await pedido;
  const resposta = page.waitForResponse((r) => r.url().endsWith("/api/conexoes")).catch(() => null);
  await botao.click();
  await resposta;
  const gaveta = page.getByTestId("gaveta");
  await expect(gaveta).toBeVisible();
  return gaveta;
}

test("conta sem conexões vê \"Para conhecer\" com perfis reais de teste", async ({ page, baseURL }, testInfo) => {
  const gaveta = await abrirMenu(page, baseURL!, { radioon_demo_menu: "ouvinte" });
  const linha = gaveta.getByTestId("gaveta-conexoes");
  await expect(linha.getByRole("heading", { name: "Para conhecer" })).toBeVisible({ timeout: 10_000 });
  const links = linha.getByRole("link");
  expect(await links.count()).toBeGreaterThanOrEqual(2);
  for (const href of await links.evaluateAll((l) => l.map((a) => a.getAttribute("href")))) expect(href).toMatch(/^\/perfil\//);
  await expect(linha.getByText("Ver todos")).toHaveCount(0);
  await expect(linha.locator('[aria-hidden="true"].animate-pulse')).toHaveCount(0);
  await testInfo.attach(`${testInfo.project.name}-433-para-conhecer`, { body: await page.screenshot(), contentType: "image/png" });
});

test("conta com conexões vê as conexões primeiro", async ({ page, baseURL }) => {
  const gaveta = await abrirMenu(page, baseURL!, { radioon_demo_menu: "1" });
  const linha = gaveta.getByTestId("gaveta-conexoes");
  const itens = linha.getByRole("listitem");
  await expect(itens.first()).toBeVisible({ timeout: 10_000 });
  await expect(itens.first()).not.toHaveAttribute("data-sugestao", "");
  await expect(linha.getByRole("heading", { name: "Para conhecer" })).toHaveCount(0);
  // Sugestões, se houver, ficam depois de todas as conexões.
  const marcas = await itens.evaluateAll((l) => l.map((li) => li.hasAttribute("data-sugestao")));
  const primeira = marcas.indexOf(true);
  if (primeira >= 0) expect(marcas.slice(primeira).every(Boolean) || marcas.slice(primeira, -1).every(Boolean)).toBe(true);
});

test("sem outros perfis nem conexões, a linha não aparece", async ({ page, baseURL }) => {
  const gaveta = await abrirMenu(page, baseURL!, { radioon_demo_menu: "ouvinte", radioon_demo_sem_perfis: "1" });
  await expect(gaveta.getByRole("link", { name: "Seu perfil" })).toBeVisible();
  await expect(gaveta.getByTestId("gaveta-conexoes")).toHaveCount(0);
});
