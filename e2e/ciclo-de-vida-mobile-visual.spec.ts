import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Ciclo de vida (#271, item 7) em emulação mobile, com a demonstração das prévias (nada é gravado):
// destaque no perfil público (Clara Sintonia: story vencido no destaque "Bastidores"), criar destaque a partir do
// Arquivo (Lia Norte, cookie `radioon_demo_perfil=1`) e playlist arquivada só em Perfil › Playlister › Arquivadas.

const CLARA = "00000000-0000-4000-8000-000000000201";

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

test("destaque aparece no perfil e abre no visualizador; o story vencido segue fora da linha de stories", async ({ page }, testInfo) => {
  await page.goto(`/perfil/${CLARA}`);
  const destaques = page.getByTestId("destaques");
  await expect(destaques.getByRole("heading", { name: "Destaques" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Bastidores da playlist da manhã.")).toHaveCount(0);
  await foto(page, "ciclo-01-destaques-perfil", testInfo);
  const visor = page.getByRole("dialog", { name: /Stories de Clara Sintonia/ });
  await tocar(
    () => destaques.getByRole("button", { name: "Ver destaque Bastidores" }).click(),
    () => expect(visor).toBeVisible({ timeout: 2_000 }),
  );
  await expect(visor.getByText("Bastidores da playlist da manhã.")).toBeVisible();
  await foto(page, "ciclo-02-destaque-aberto", testInfo);
  await visor.getByRole("button", { name: "Fechar stories" }).click();
  await expect(visor).toBeHidden();
});

test("Arquivo: criar destaque com story arquivado; playlist arquivada só em Arquivadas", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/minha-radio?aba=ouvinte");
  const main = page.getByRole("main");
  const arquivo = main.getByTestId("stories-arquivados");
  await expect(arquivo).toBeVisible({ timeout: 20_000 });
  const painel = page.getByRole("dialog", { name: "Novo destaque" });
  await tocar(
    () => arquivo.getByRole("button", { name: "Novo destaque" }).click(),
    () => expect(painel).toBeVisible({ timeout: 1_000 }),
  );
  await painel.getByLabel("Nome do destaque").fill("Estúdio");
  // Sem story escolhido: erro ao lado do formulário (o botão fica ativo).
  await painel.getByRole("button", { name: "Destacar no perfil" }).click();
  await expect(painel.getByRole("alert")).toHaveText("Escolha pelo menos um story.");
  await painel.getByRole("checkbox", { name: /Gravando a voz do refrão novo/ }).check();
  await foto(page, "ciclo-03-novo-destaque", testInfo);
  await painel.getByRole("button", { name: "Destacar no perfil" }).click();
  await expect(painel).toBeHidden();
  await expect(arquivo.getByRole("status").filter({ hasText: "Estúdio" })).toHaveText("Destaque “Estúdio” salvo no seu perfil.");

  // Remover destaque (Sprint 2026-51, item 5): confirma no painel e o destaque sai da lista; os stories ficam no Arquivo.
  const seus = arquivo.getByTestId("destaques-do-dono");
  const remover = page.getByRole("dialog", { name: "Remover destaque" });
  await tocar(
    () => seus.getByRole("button", { name: "Remover destaque Turnê" }).click(),
    () => expect(remover).toBeVisible({ timeout: 1_000 }),
  );
  await foto(page, "ciclo-05-remover-destaque", testInfo);
  await remover.getByRole("button", { name: "Remover do perfil" }).click();
  await expect(remover).toBeHidden();
  await expect(seus.getByRole("status")).toHaveText("Destaque “Turnê” removido do seu perfil.");
  await expect(seus.getByText("Nenhum destaque no seu perfil.")).toBeVisible();

  // Playlister: a arquivada fica em Arquivadas (só o dono vê), fora das publicadas.
  await page.goto("/minha-radio?aba=playlister");
  // #406: as listas ficam abaixo das abas de estatística, em "seus conteúdos".
  const playlister = main.getByTestId("seus-conteudos");
  await expect(main.getByTestId("painel-playlister")).toBeVisible({ timeout: 20_000 });
  await expect(playlister.getByTestId("playlists-arquivadas").getByRole("link", { name: /Verão que passou/ })).toBeVisible();
  await expect(playlister.getByRole("region", { name: "Playlists publicadas" }).getByText("Verão que passou")).toHaveCount(0);
  await foto(page, "ciclo-04-playlists-arquivadas", testInfo);

  // Biblioteca não lista a arquivada.
  await page.goto("/biblioteca");
  const playlists = page.getByRole("region", { name: "Playlists" });
  await expect(playlists.getByRole("heading", { name: "Suas playlists" })).toBeVisible({ timeout: 20_000 });
  await expect(playlists.getByText("Rascunho de teste").first()).toBeVisible();
  await expect(playlists.getByText("Verão que passou")).toHaveCount(0);
});
