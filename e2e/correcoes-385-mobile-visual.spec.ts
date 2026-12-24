import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Correções do teste de 14/12 (#385) em emulação mobile, com a demonstração das prévias (nada é gravado):
// 1. gaveta Compartilhar por cima de tudo, sem o mini player; 4. Criar › Playlist abre direto o editor;
// 5. foto do menu na base do texto "radioOn"; 6. "Suas faixas" no perfil, sem "Meus envios"; 7. menu lateral enxuto.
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
  test(`menu lateral enxuto, foto na base da logo e Suas faixas no perfil (${t})`, async ({ page, baseURL }, testInfo) => {
    test.setTimeout(120_000);
    await tema(page, t);
    await page.context().addCookies([
      { name: "radioon_demo_menu", value: "1", url: baseURL! },
      { name: "radioon_demo_perfil", value: "1", url: baseURL! },
    ]);
    await page.goto("/biblioteca");
    const avatar = page.getByTestId("menu-avatar");
    await expect(avatar).toBeVisible({ timeout: 20_000 });

    // 5. Foto (40 px de novo desde a #421, alvo de 44 px) com o pé do anel 1–2 px abaixo da base do bloco "On" (258/270 da altura da imagem da logo; #431).
    const logo = page.locator("header img:visible").first();
    const [l, a, b] = await Promise.all([logo.boundingBox(), avatar.boundingBox(), page.getByTestId("menu-abrir").boundingBox()]);
    expect(Math.round(a!.width)).toBe(40);
    expect(Math.round(b!.width)).toBeGreaterThanOrEqual(44);
    expect(Math.abs(a!.y + a!.height + 2 - (l!.y + (l!.height * 258) / 270) - 1.5)).toBeLessThanOrEqual(1.5); // + anel de 2 px

    // 6. Biblioteca sem "Meus envios" (nem ícone de pasta).
    await expect(page.getByRole("link", { name: "Meus envios" })).toHaveCount(0);

    // 7. Gaveta: topo com foto, nome e o papel mais alto, sem pontos (#398; abre o perfil); 2 itens; legais pequenos; Sair por último.
    const gaveta = page.getByTestId("gaveta");
    await tocar(
      () => page.getByTestId("menu-abrir").click(),
      () => expect(gaveta).toBeVisible({ timeout: 2_000 }),
    );
    await expect(gaveta.getByTestId("gaveta-conta")).toHaveAttribute("href", /^\/perfil\//);
    await expect(gaveta.getByTestId("gaveta-conta")).toContainText("Lia Norte");
    await expect(gaveta.getByTestId("gaveta-papel")).toHaveText("Artista");
    await expect(gaveta.getByText(/pontos?$/)).toHaveCount(0);
    await expect(gaveta.getByRole("navigation", { name: "Conta" }).getByRole("link")).toHaveText(["Seu perfil", "Seus números", "Configurações"]); // #404: "Seguindo" virou o carrossel de conexões
    for (const fora of ["Seus pontos", "Meus envios", "Enviar música"]) await expect(gaveta.getByText(fora)).toHaveCount(0);
    await expect(gaveta.getByRole("navigation", { name: "Legal" }).getByRole("link")).toHaveText(["Privacidade", "Termos"]);
    const sair = gaveta.getByRole("button", { name: "Sair" });
    await expect(sair).toBeVisible();
    const [legal, s] = await Promise.all([gaveta.getByRole("navigation", { name: "Legal" }).boundingBox(), sair.boundingBox()]);
    expect(s!.y).toBeGreaterThan(legal!.y);
    await foto(page, `385-02-menu-${t}`, testInfo);
    await page.keyboard.press("Escape");
    await expect(gaveta).toHaveAttribute("inert", "");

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
