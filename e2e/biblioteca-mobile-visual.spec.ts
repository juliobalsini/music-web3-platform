import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Biblioteca v2 (#321) em emulação mobile. Com o cookie `radioon_demo_perfil=1` (só fora de produção) a página usa a
// artista demo Lia Norte: escutas da semana, playlist publicada e rascunho (lib/perfil/dados.ts). Visitante: gêneros
// populares e sugestões para começar.

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 5_000 });
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

test("Biblioteca: som da semana, seus gêneros com %, sugestões e suas playlists", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { name: "Biblioteca", level: 1 })).toBeVisible({ timeout: 20_000 });
  const som = page.getByTestId("som-da-semana");
  await expect(som.getByRole("heading", { name: "Seu som da semana" })).toBeVisible();
  await expect(som.getByRole("list", { name: "Resumo da semana" }).getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Seus gêneros" })).toBeVisible();
  const generos = page.getByTestId("seus-generos").getByRole("link");
  expect(await generos.count()).toBeGreaterThan(0);
  await expect(generos.first()).toHaveAccessibleName(/% das suas escutas$/);
  await expect(generos.first()).toHaveAttribute("href", /^\/explorar\?genero=/);
  // Demo: a Lia já ouviu todas as faixas dos outros artistas, então não há sugestão (seção some, sem vazio).
  await expect(page.getByRole("region", { name: "Sugestões para você" })).toHaveCount(0);
  const playlists = page.getByRole("region", { name: "Playlists" });
  await expect(playlists.getByRole("heading", { name: "Suas playlists" })).toBeVisible();
  // #404: sem "+" nem "Criar playlist" na Biblioteca (criar fica só na aba Criar).
  await expect(page.getByRole("link", { name: "Criar playlist" })).toHaveCount(0);
  // Ordem: som da semana → gêneros → playlists.
  let ultimo = -1;
  for (const loc of [som, page.getByTestId("seus-generos"), playlists]) {
    const caixa = await loc.boundingBox();
    expect(caixa).not.toBeNull();
    expect(caixa!.y).toBeGreaterThan(ultimo);
    ultimo = caixa!.y;
  }
  await foto(page, "biblioteca-01-som-da-semana", testInfo);
  await playlists.scrollIntoViewIfNeeded();
  await foto(page, "biblioteca-02-generos-playlists", testInfo);
  await generos.first().click();
  await expect(page).toHaveURL(/\/explorar\?genero=/);
  await expect(page.getByRole("heading", { name: /^Gênero:/ })).toBeVisible();
});

test("Biblioteca: visitante vê gêneros para começar e sugestões", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { name: "Gêneros para começar" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("som-da-semana")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Sugestões para você" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Entre na radioOn" })).toBeVisible();
  await page.getByRole("region", { name: "Sugestões para você" }).scrollIntoViewIfNeeded();
  await foto(page, "biblioteca-03-visitante", testInfo);
});
