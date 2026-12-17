import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Perfil com identidades (#231) em emulação mobile. A prévia não tem conta de teste: o cookie `radioon_demo_perfil=1`
// abre /minha-radio como a artista demo Lia Norte (faixas, playlist publicada e rascunho), só fora de produção
// (lib/perfil/dados.ts). Os ajustes valem no aparelho; nada é gravado na conta.

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

/** Toque que só responde depois de hidratar: repete até a condição valer. */
async function tocar(acao: () => Promise<void>, conferir: () => Promise<void>) {
  await expect(async () => {
    await acao();
    await conferir();
  }).toPass({ timeout: 15_000 });
}

test("perfil: Ouvinte, Artista e Playlister com a última aba lembrada", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/minha-radio");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible({ timeout: 20_000 });
  const seletor = main.getByRole("radiogroup", { name: "Identidades do perfil" });
  await expect(seletor.getByRole("radio")).toHaveText(["Ouvinte", "Artista", "Playlister"]);
  await expect(seletor.getByRole("radio", { name: "Ouvinte" })).toHaveAttribute("aria-checked", "true");
  // #398: Ouvinte é a base de todos; Artista e Playlister são conquistas.
  await expect(main.locator("[aria-label=Selos] li")).toHaveText(["Ouvinte", "Artista", "Playlister"]);

  // #406: as abas são só estatística; o perfil de ouvinte editável fica abaixo, em "seus conteúdos".
  const ouvinte = main.getByTestId("painel-ouvinte");
  const conteudos = main.getByTestId("seus-conteudos");
  // #404: sem meta nem pontos; a sequência de dias fica.
  await expect(ouvinte.getByTestId("meta")).toHaveCount(0);
  await expect(ouvinte.getByText(/pontos/i)).toHaveCount(0);
  await expect(ouvinte.getByTestId("sequencia")).toBeVisible();
  await expect(ouvinte.getByRole("heading", { name: "Seu perfil de ouvinte" })).toHaveCount(0);
  await expect(ouvinte.getByRole("button")).toHaveCount(0);
  await expect(conteudos.getByRole("heading", { name: "Seu perfil de ouvinte" })).toBeVisible();
  await tocar(
    () => conteudos.getByText("Rock", { exact: true }).click(),
    () => expect(conteudos.getByTestId("pref-gosto-rock")).toBeChecked({ timeout: 500 }),
  );
  await tocar(
    () => conteudos.getByText("Chuva", { exact: true }).click(),
    () => expect(conteudos.getByTestId("pref-clima-chuva")).toBeChecked({ timeout: 500 }),
  );
  await tocar(
    // O card do story arquivado (#271) também diz "Novo": o alvo é a opção de descoberta.
    () => conteudos.locator("label", { has: page.getByTestId("pref-descoberta-novo") }).click(),
    () => expect(conteudos.getByTestId("pref-descoberta-novo")).toBeChecked({ timeout: 500 }),
  );
  const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem("radioon:prefs") ?? "{}"));
  expect(prefs).toMatchObject({ gostos: ["rock"], climas: ["chuva"], descoberta: "novo" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await foto(page, "perfil-01-ouvinte", testInfo);

  // Artista: números, perfil de artista (bio e foto) e o story de bio.
  await page.evaluate(() => window.scrollTo(0, 0));
  await tocar(
    () => seletor.getByRole("radio", { name: "Artista" }).click(),
    () => expect(main.getByTestId("painel-artista")).toBeVisible({ timeout: 500 }),
  );
  await expect(page).toHaveURL(/aba=artista/);
  const artista = main.getByTestId("painel-artista");
  await expect(artista.getByRole("heading", { name: "Perfil de artista" })).toHaveCount(0);
  await expect(artista.getByRole("link", { name: /Enviar música/ })).toHaveCount(0);
  await expect(conteudos.getByRole("heading", { name: "Perfil de artista" })).toBeVisible();
  await expect(conteudos.getByRole("textbox", { name: "Frase da bio" })).toHaveValue(/Canções de porto/);
  await expect(conteudos.getByTestId("pref-story-bio")).toHaveAttribute("aria-checked", "true");
  await expect(ouvinte).toBeHidden();
  await foto(page, "perfil-02-artista", testInfo);

  // Playlister: publicadas com salvamentos e escutas, e o atalho Nova playlist.
  await tocar(
    () => seletor.getByRole("radio", { name: "Playlister" }).click(),
    () => expect(main.getByTestId("painel-playlister")).toBeVisible({ timeout: 500 }),
  );
  const playlister = main.getByTestId("painel-playlister");
  await expect(playlister.getByTestId("nova-playlist")).toHaveCount(0);
  await expect(conteudos.getByRole("heading", { name: "Suas playlists" })).toBeVisible();
  await expect(conteudos.getByRole("link", { name: /Porto de domingo/ })).toBeVisible();
  await expect(conteudos.getByRole("heading", { name: "Rascunhos" })).toHaveCount(0); // rascunhos ficam só na Biblioteca
  await expect(conteudos.getByTestId("nova-playlist")).toHaveAttribute("href", "/playlist/nova");
  await foto(page, "perfil-03-playlister", testInfo);

  // Sem ?aba=, volta na última aba usada neste aparelho.
  await page.goto("/minha-radio");
  await expect(main.getByRole("radiogroup", { name: "Identidades do perfil" }).getByRole("radio", { name: "Playlister" })).toHaveAttribute("aria-checked", "true", { timeout: 20_000 });
  // ?aba= vale mais que a lembrada; o nome antigo "voce" abre Ouvinte.
  await page.goto("/minha-radio?aba=voce");
  await expect(main.getByTestId("painel-ouvinte")).toBeVisible({ timeout: 20_000 });
});

test("perfil público: mesmo seletor, só o lado público", async ({ page }, testInfo) => {
  await page.goto("/perfil/00000000-0000-4000-8000-000000000601");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible({ timeout: 20_000 });
  const seletor = main.getByRole("radiogroup", { name: "Identidades do perfil" });
  await expect(seletor.getByRole("radio")).toHaveText(["Ouvinte", "Artista"]);
  await expect(seletor.getByRole("radio", { name: "Artista" })).toHaveAttribute("aria-checked", "true");
  await expect(main.getByTestId("bio-publica")).toHaveText(/Canções de porto/);
  await tocar(
    () => seletor.getByRole("radio", { name: "Ouvinte" }).click(),
    () => expect(main.getByTestId("gostos-publicos")).toBeVisible({ timeout: 500 }),
  );
  await expect(main.getByTestId("gostos-publicos").locator("li")).toHaveText(["MPB", "Folk", "Bossa nova"]);
  // Estatísticas seguem privadas.
  await expect(page.getByTestId("meta")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Seu perfil de ouvinte" })).toHaveCount(0);
  await foto(page, "perfil-04-publico", testInfo);
});
