import { expect, test } from "@playwright/test";


// #317: /diagnostico responde 200 sem dado pessoal; topo deslogado em 360 px com ícone de menu alinhado à base da marca.
test.use({ viewport: { width: 360, height: 740 } });

test("diagnóstico abre e mostra servidor e aparelho", async ({ page }) => {
  const r = await page.goto("/diagnostico");
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Diagnóstico", exact: true })).toBeVisible();
  await expect(page.getByText("Proxy rodou nesta requisição")).toBeVisible();
  await expect(page.getByText("FedCM disponível")).toBeVisible();
});

// Navegação v3 (#475): sem menu ☰; o topo deslogado mostra a marca e a barra inferior tem 5 destinos.
test("topo deslogado: marca visível e barra v3 sem menu ☰", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "radioOn, início" }).first()).toBeVisible();
  await expect(page.getByTestId("menu-abrir")).toHaveCount(0);
  await expect(page.getByTestId("nav-inferior")).toHaveAttribute("data-nav", "v3");
});
