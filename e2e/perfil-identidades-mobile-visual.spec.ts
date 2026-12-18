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

test("Seus números: só estatística; a gestão fica no modo Editar do perfil (#428)", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/minha-radio");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Seus números" })).toBeVisible({ timeout: 20_000 });
  const seletor = main.getByRole("radiogroup", { name: "Identidades do perfil" });
  // #445: abas pela função; selo só das conquistas (todo mundo ouve, "Ouvinte" não é rótulo).
  await expect(seletor.getByRole("radio")).toHaveText(["Você ouve", "Sua música", "Suas playlists"]);
  await expect(seletor.getByRole("radio", { name: "Você ouve" })).toHaveAttribute("aria-checked", "true");
  await expect(main.locator("[aria-label=Selos] li")).toHaveText(["Artista", "Playlister"]);
  const ouvinte = main.getByTestId("painel-ouvinte");
  // #404: sem meta nem pontos; a sequência de dias fica.
  await expect(ouvinte.getByTestId("meta")).toHaveCount(0);
  await expect(ouvinte.getByText(/pontos/i)).toHaveCount(0);
  await expect(ouvinte.getByTestId("sequencia")).toBeVisible();
  await expect(ouvinte.getByRole("button")).toHaveCount(0);
  // Nenhum bloco de gestão nesta tela.
  await expect(main.getByTestId("seus-conteudos")).toHaveCount(0);
  await expect(main.getByText(/Novo destaque|Suas faixas|Fora do perfil|Seu perfil de ouvinte/)).toHaveCount(0);
  // "Suas playlists" agora é o nome da aba (#445); o antigo bloco de gestão com esse título não volta.
  await expect(main.getByRole("heading", { name: "Suas playlists" })).toHaveCount(0);
  await foto(page, "perfil-01-numeros-ouvinte", testInfo);

  await tocar(
    () => seletor.getByRole("radio", { name: "Sua música" }).click(),
    () => expect(main.getByTestId("painel-artista")).toBeVisible({ timeout: 500 }),
  );
  await expect(page).toHaveURL(/aba=artista/);
  await expect(ouvinte).toBeHidden();
  await foto(page, "perfil-02-numeros-artista", testInfo);
  await tocar(
    () => seletor.getByRole("radio", { name: "Suas playlists" }).click(),
    () => expect(main.getByTestId("painel-playlister")).toBeVisible({ timeout: 500 }),
  );
  await expect(main.getByTestId("nova-playlist")).toHaveCount(0);
  await foto(page, "perfil-03-numeros-playlister", testInfo);

  // Sem ?aba=, volta na última aba usada neste aparelho.
  await page.goto("/minha-radio");
  await expect(seletor.getByRole("radio", { name: "Suas playlists" })).toHaveAttribute("aria-checked", "true", { timeout: 20_000 });
  // ?aba= vale mais que a lembrada; o nome antigo "voce" abre "Você ouve".
  await page.goto("/minha-radio?aba=voce");
  await expect(main.getByTestId("painel-ouvinte")).toBeVisible({ timeout: 20_000 });

  // Gestão: só no modo Editar do próprio perfil.
  await page.goto("/perfil/00000000-0000-4000-8000-000000000601");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible({ timeout: 20_000 });
  await expect(main.getByTestId("seus-conteudos")).toHaveCount(0);
  await expect(main.getByTestId("seus-numeros")).toHaveAttribute("href", "/minha-radio");
  await tocar(
    () => main.getByTestId("editar-perfil").click(),
    () => expect(main.getByTestId("seus-conteudos")).toBeVisible({ timeout: 1_000 }),
  );
  const conteudos = main.getByTestId("seus-conteudos");
  await expect(conteudos.getByRole("heading", { name: "Seu perfil de ouvinte" })).toBeVisible();
  await tocar(
    () => conteudos.getByText("Rock", { exact: true }).click(),
    () => expect(conteudos.getByTestId("pref-gosto-rock")).toBeChecked({ timeout: 500 }),
  );
  await expect(conteudos.getByRole("heading", { name: "Perfil de artista" })).toBeVisible();
  // #428: frase, cidade, Sobre e moods se editam no lugar; o formulário do artista não os repete.
  await expect(conteudos.getByRole("textbox", { name: "Frase da bio" })).toHaveCount(0);
  await expect(conteudos.getByRole("textbox", { name: "Sobre você" })).toHaveCount(0);
  await expect(conteudos.getByRole("textbox", { name: "Soa como" })).toBeVisible();
  await expect(conteudos.getByRole("combobox", { name: "Ouça primeiro" })).toBeVisible();
  await expect(conteudos.getByTestId("pref-story-bio")).toHaveAttribute("aria-checked", "true");
  await expect(conteudos.getByTestId("suas-faixas")).toBeVisible();
  // Playlists só na Biblioteca; criar story só na aba Criar.
  await expect(conteudos.getByText(/Suas playlists|Rascunhos|Fora do perfil/)).toHaveCount(0);
  await expect(conteudos.getByTestId("nova-playlist")).toHaveCount(0);
  await foto(page, "perfil-04-editar-gestao", testInfo);
});
