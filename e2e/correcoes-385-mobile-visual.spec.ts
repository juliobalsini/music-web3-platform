import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Correções do teste de 14/12 (#385) em emulação mobile, com a demonstração das prévias (nada é gravado):
// 1. gaveta Compartilhar por cima de tudo, sem o mini player; 4. Criar › Playlist abre direto o editor;
// 6. "Suas faixas" no perfil, sem "Meus envios". (Itens 5 e 7, foto/gaveta do menu ☰, saíram com a nav v3; #475.)
// Prints nos 3 temas (Original, Grafite, Azul On).

const FAIXA_DEMO = "00000000-0000-4000-8000-000000000001";
const PLAYLIST_DEMO_VAZIA = "00000000-0000-4000-8000-000000000702";
const TEMAS = ["original", "grafite", "azul"] as const;

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

async function tema(page: Page, t: (typeof TEMAS)[number]) {
  await page.addInitScript((v) => localStorage.setItem("radioon:prefs", JSON.stringify({ tema: v })), t);
}

/** Toque que só responde depois de hidratar: repete até a condição valer. */
async function tocar(acao: () => Promise<void>, conferir: () => Promise<void>) {
  await expect(async () => {
    await acao();
    await conferir();
  }).toPass({ timeout: 15_000 });
}

test("compartilhar abre por cima de tudo e o mini player some enquanto aberto", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  const main = page.getByRole("main");
  const mini = page.getByTestId("mini-player");
  await tocar(
    () => main.getByRole("button", { name: /^Tocar / }).first().click(),
    () => expect(mini).toBeVisible({ timeout: 3_000 }),
  );
  const painel = page.getByRole("region", { name: "Compartilhar" });
  await tocar(
    () => main.getByTestId("botao-compartilhar").click(),
    () => expect(painel).toBeVisible({ timeout: 2_000 }),
  );
  // A camada vai direto ao <body> (nenhum contêiner a prende abaixo do mini player) e o mini player some.
  expect(await page.getByTestId("sobre-tudo").evaluate((el) => el.parentElement === document.body)).toBe(true);
  await expect(mini).toBeHidden();
  await expect(painel.getByRole("link", { name: "WhatsApp" })).toBeVisible();
  await expect(painel.getByRole("button", { name: "Copiar link" })).toBeVisible();
  await foto(page, "385-01-compartilhar", testInfo);
  await painel.getByRole("button", { name: "Fechar painel" }).click();
  await expect(painel).toBeHidden();
  await expect(mini).toBeVisible();
});

test("Criar › Playlist abre direto o editor", async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: "radioon_demo_editor", value: "1", url: baseURL! }]);
  await page.goto("/playlist/nova");
  // #442: o editor abre na hora (sem "Abrindo o editor…") e a URL vira a do rascunho sem remontar.
  await expect(page.getByRole("main").getByTestId("editor-playlist")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("abrindo-editor")).toHaveCount(0);
  await expect(page).toHaveURL(`/playlist/${PLAYLIST_DEMO_VAZIA}`, { timeout: 20_000 });
  // Voltar não cai na tela intermediária (replace).
  await expect(page.getByRole("heading", { name: "Nova playlist" })).toHaveCount(0);
});

for (const t of TEMAS) {
  test(`Suas faixas no perfil (${t})`, async ({ page, baseURL }, testInfo) => {
    test.setTimeout(120_000);
    await tema(page, t);
    await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
    // 6. Perfil › Artista: "Suas faixas" com capa, título e ⋯ (editar/apagar), só para o dono.
    await page.goto("/perfil/00000000-0000-4000-8000-000000000601");
    await page.locator("[data-testid=editar-perfil]:visible").first().click();
    // Com o streaming, o React deixa por instantes uma cópia oculta do trecho: só a visível.
    const suas = page.locator("[data-testid=suas-faixas]:visible");
    await expect(suas.getByRole("heading", { name: "Suas faixas" })).toBeVisible({ timeout: 20_000 });
    const primeira = suas.getByRole("listitem").first();
    await expect(primeira.getByRole("button", { name: /^Mais ações: / })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ver todos os envios|Meus envios/ })).toHaveCount(0);
    await suas.scrollIntoViewIfNeeded();
    await foto(page, `385-03-suas-faixas-${t}`, testInfo);
    await tocar(
      () => primeira.getByRole("button", { name: /^Mais ações: / }).click(),
      () => expect(page.getByRole("menuitem", { name: "Editar título" })).toBeVisible({ timeout: 2_000 }),
    );
    await expect(page.getByRole("menuitem", { name: "Apagar" })).toBeVisible();
  });
}
