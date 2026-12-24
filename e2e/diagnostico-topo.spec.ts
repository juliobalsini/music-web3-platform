import { expect, test } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// #317: /diagnostico responde 200 sem dado pessoal; topo deslogado em 360 px com ícone de menu alinhado à base da marca.
test.use({ viewport: { width: 360, height: 740 } });

test("diagnóstico abre e mostra servidor e aparelho", async ({ page }) => {
  const r = await page.goto("/diagnostico");
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Diagnóstico", exact: true })).toBeVisible();
  await expect(page.getByText("Proxy rodou nesta requisição")).toBeVisible();
  await expect(page.getByText("FedCM disponível")).toBeVisible();
});

test("topo deslogado: menu com 44 px e base alinhada à logo", async ({ page }) => {
  await page.goto("/");
  const menu = await page.getByTestId("menu-abrir").boundingBox();
  const logo = await page.getByRole("link", { name: "radioOn, início" }).first().boundingBox();
  expect(menu && menu.width >= 44 && menu.height >= 44).toBeTruthy();
  expect(Math.abs((menu!.y + menu!.height) - (logo!.y + logo!.height))).toBeLessThanOrEqual(2);
});
