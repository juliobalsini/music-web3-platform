import { expect, test } from "@playwright/test";

// #405, fatia 3: o dono vê o perfil igual ao público e um botão discreto "Editar perfil"; no modo edição os textos
// ficam editáveis no lugar, links como ícones com "+" (gaveta) e "Pronto" sai. A prévia não tem conta de teste: o
// cookie `radioon_demo_perfil=1` faz da Lia Norte a dona (só fora de produção; nada é gravado).
const LIA = "/perfil/00000000-0000-4000-8000-000000000601";

test("visitante não vê Editar perfil", async ({ page }) => {
  await page.goto(LIA);
  await expect(page.getByRole("heading", { level: 1, name: "Lia Norte" }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("editar-perfil")).toHaveCount(0);
});

for (const tema of ["original", "grafite", "azul"] as const) {
  test(`dono: editar no lugar, links com + e Pronto (${tema})`, async ({ page, baseURL }, testInfo) => {
    test.setTimeout(120_000);
    await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
    await page.addInitScript((t) => {
      localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
      sessionStorage.setItem("radioon_abertura", "1");
    }, tema);
    await page.goto(LIA);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" }).first()).toBeVisible({ timeout: 20_000 });
    // Visão do dono = pública + Editar perfil; sem Seguir, sem lápis.
    const editar = main.getByTestId("editar-perfil");
    await expect(editar).toBeVisible();
    await expect(main.getByRole("button", { name: /^Seguir/ })).toHaveCount(0);
    await testInfo.attach(`${testInfo.project.name}-405-f3-dono-${tema}`, { body: await page.screenshot(), contentType: "image/png" });

    await expect(async () => {
      await editar.click({ timeout: 1_000 });
      await expect(main.getByTestId("pronto")).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    const nome = main.getByRole("textbox", { name: "Nome" });
    await expect(nome).toHaveValue("Lia Norte");
    await expect(main.getByTestId("bio-editar")).toBeVisible();
    await expect(main.getByRole("textbox", { name: "Cidade e país" })).toBeVisible();
    await expect(main.getByTestId("sobre-editar")).toBeVisible();
    await expect(main.getByTestId("faltas-perfil")).toBeVisible();

    // Capa (#460): o alvo abre a gaveta com câmera e galeria; sem capa, nada de "Remover".
    await main.getByTestId("capa-editar").click();
    const gavetaCapa = page.getByRole("dialog", { name: "Capa do perfil" });
    await expect(gavetaCapa.getByTestId("capa-tirar")).toBeVisible();
    await expect(gavetaCapa.getByTestId("capa-escolher")).toBeVisible();
    await expect(gavetaCapa.getByTestId("capa-remover")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(gavetaCapa).toBeHidden();

    // Cidade salva sozinha ao sair do campo.
    await main.getByRole("textbox", { name: "Cidade e país" }).fill("Recife, Brasil");
    await main.getByRole("textbox", { name: "Cidade e país" }).press("Enter");
    await expect(page.getByTestId("salvo")).toHaveText("Salvo", { timeout: 10_000 });

    // Links: "+" abre a gaveta; @ vira Instagram.
    const antes = await main.getByTestId("link-edicao").count();
    await main.getByTestId("adicionar-link").click();
    const gaveta = page.getByRole("dialog", { name: "Adicionar link" });
    await gaveta.getByRole("textbox", { name: "Link ou @" }).fill("@lianorte");
    await expect(gaveta).toContainText("Instagram · @lianorte");
    await testInfo.attach(`${testInfo.project.name}-405-f3-gaveta-${tema}`, { body: await page.screenshot(), contentType: "image/png" });
    await gaveta.getByRole("button", { name: "Adicionar" }).click();
    await expect(main.getByTestId("link-edicao")).toHaveCount(antes + 1);
    await expect(page.getByTestId("salvo")).toHaveText("Salvo", { timeout: 10_000 });
    // Teclado: Delete tira o link.
    await main.getByTestId("link-edicao").last().focus();
    await page.keyboard.press("Delete");
    await expect(main.getByTestId("link-edicao")).toHaveCount(antes);
    await main.getByTestId("adicionar-link").click();
    await gaveta.getByRole("textbox", { name: "Link ou @" }).fill("@lianorte");
    await gaveta.getByRole("button", { name: "Adicionar" }).click();
    await expect(page.getByTestId("salvo")).toHaveText("Salvo", { timeout: 10_000 });
    await page.screenshot({ fullPage: false }).then((body) => testInfo.attach(`${testInfo.project.name}-405-f3-editando-${tema}`, { body, contentType: "image/png" }));

    await main.getByTestId("pronto").click();
    await expect(main.getByTestId("editar-perfil")).toBeVisible();
    await expect(main.getByRole("textbox", { name: "Nome" })).toHaveCount(0);
  });
}

test("dono: foto é alvo de toque com gaveta câmera/galeria e o atalho das faltas a abre (#459)", async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.goto(LIA);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" }).first()).toBeVisible({ timeout: 20_000 });
  await expect(main.getByTestId("foto-editar")).toHaveCount(0);
  const editar = main.getByTestId("editar-perfil");
  await expect(async () => {
    await editar.click({ timeout: 1_000 });
    await expect(main.getByTestId("pronto")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await main.getByTestId("foto-editar").click();
  const gaveta = page.getByRole("dialog", { name: "Foto do perfil" });
  await expect(gaveta.getByTestId("foto-tirar")).toBeVisible();
  await expect(gaveta.getByTestId("foto-escolher")).toBeVisible();
});

test("dono: fluxo completo por toques — foto, cidade, 3 gêneros e bio em editor focado (#459)", async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.goto(LIA);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" }).first()).toBeVisible({ timeout: 20_000 });
  const editar = main.getByTestId("editar-perfil");
  await expect(async () => {
    await editar.click({ timeout: 1_000 });
    await expect(main.getByTestId("pronto")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  // Foto: a gaveta abre e fecha.
  await main.getByTestId("foto-editar").click();
  const fotoGaveta = page.getByRole("dialog", { name: "Foto do perfil" });
  await expect(fotoGaveta.getByTestId("foto-escolher")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(fotoGaveta).toBeHidden();

  // Cidade: salva sozinha.
  const cidade = main.getByRole("textbox", { name: "Cidade e país" });
  await cidade.fill("Recife, Brasil");
  await cidade.press("Enter");
  await expect(page.getByTestId("salvo")).toHaveText("Salvo", { timeout: 10_000 });

  // Gêneros/climas: três ligados.
  const chips = main.getByTestId("mood-edicao");
  const total = await chips.count();
  expect(total).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < 3; i++) {
    const chip = chips.nth(i);
    if ((await chip.getAttribute("aria-pressed")) === "true") await chip.click();
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  }

  // Bio: editor focado, limite de 150.
  await main.getByTestId("bio-editar").click();
  const editor = page.getByRole("dialog", { name: "Bio" });
  const campo = editor.getByRole("textbox", { name: "Bio" });
  await campo.fill("Música de beira de rio. ".repeat(10));
  expect((await campo.inputValue()).length).toBeLessThanOrEqual(150);
  await campo.fill("Música de beira de rio.");
  await editor.getByTestId("editor-focado-pronto").click();
  await expect(main.getByTestId("bio-editar")).toContainText("Música de beira de rio.");

  await main.getByTestId("pronto").click();
  await expect(main.getByTestId("editar-perfil")).toBeVisible();
});
