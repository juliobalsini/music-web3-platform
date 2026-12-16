import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// #405 fatia 1 (checkpoint de design): protótipo do Perfil v2 fora de produção, com dados de demonstração.

async function axe(page: Page, nome: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => ({ id: v.id, alvos: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
  expect(graves, `${nome}: violações graves do axe`).toEqual([]);
}

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-405-${nome}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
}

test.beforeEach(async ({ page }) => {
  // Sem o deslize do indicador das abas: o axe mediria o contraste no meio da transição.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
});

test("perfil v2 (visitante): abas em carrosséis e ícones das redes", async ({ page }, testInfo) => {
  await page.goto("/prototipo/perfil-v2");
  await expect(page.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible();
  await expect(page.getByTestId("links-perfil").getByRole("link")).toHaveCount(4);
  await expect(page.getByRole("radio", { name: "Artista" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("painel-artista").getByRole("heading", { name: "Fãs" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Tocar para editar/ })).toHaveCount(0);
  await axe(page, "visitante-artista");
  await foto(page, "visitante-artista", testInfo);
  await page.getByRole("radio", { name: "Ouvinte" }).click();
  await expect(page.getByTestId("painel-ouvinte").getByRole("heading", { name: "Mais tocadas" })).toBeVisible();
  await axe(page, "visitante-ouvinte");
  await foto(page, "visitante-ouvinte", testInfo);
  await page.getByRole("radio", { name: "Playlister" }).click();
  await expect(page.getByTestId("painel-playlister").getByRole("heading", { name: "Playlisters que indica" })).toBeVisible();
});

test("perfil v2 (dono): editar tocando, link inteligente e salvo automático", async ({ page }, testInfo) => {
  await page.goto("/prototipo/perfil-v2?ver=dono");
  await page.getByRole("button", { name: /^Nome: Lia Norte/ }).click();
  const campo = page.getByRole("textbox", { name: "Nome" });
  await campo.fill("Lia Norte e Banda");
  await campo.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lia Norte e Banda");
  await expect(page.getByTestId("salvo")).toContainText(/Salv/);
  const link = page.getByRole("textbox", { name: "Adicionar link" });
  await link.fill("tiktok.com/@lianorte");
  await page.getByRole("button", { name: "Adicionar TikTok @lianorte" }).click();
  await expect(page.getByTestId("editor-links").getByRole("listitem")).toHaveCount(5);
  await page.getByRole("button", { name: "Tirar @lianorte" }).last().click();
  await expect(page.getByTestId("editor-links").getByRole("listitem")).toHaveCount(4);
  await expect(page.getByTestId("mostrar-ouvinte")).toHaveAttribute("aria-checked", "true");
  await axe(page, "dono");
  await foto(page, "dono", testInfo);
});
