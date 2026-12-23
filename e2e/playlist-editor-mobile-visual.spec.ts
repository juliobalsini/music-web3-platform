import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Editor de playlist logado (issue #122) em emulação mobile. A prévia não tem conta de teste: o cookie de teste
// `radioon_demo_editor=1` abre o rascunho de demonstração …0701 como "seu" (só fora de produção) e as ações do editor
// respondem sem gravar nada (lib/playlists/demo-editor.ts). Faixas iniciais: Madrugada no Convés (destaque e nota),
// Faróis e Ondas curtas.

const PL = "/playlist/00000000-0000-4000-8000-000000000701";
const VAZIA = "/playlist/00000000-0000-4000-8000-000000000702";

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

const titulos = (page: Page) => page.getByTestId("titulo-faixa-editor").allInnerTexts();

test("sem o cookie de teste, o rascunho de demonstração não existe", async ({ page }) => {
  await page.goto(PL);
  // 404 com banco real; sem banco no CI a leitura falha e a tela mostra o erro com código (#326), nunca o editor.
  await expect(page.getByRole("heading", { name: /Página não encontrada|Não foi possível abrir esta playlist/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("editor-playlist")).toHaveCount(0);
});

test("editor v3 (#442): Criar › Playlist abre na hora; + voa para a lista; reordenar, remover/desfazer e publicar", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_editor", value: "1", url: baseURL! }]);
  await page.goto("/playlist/nova");
  const editor = page.getByRole("main").getByTestId("editor-playlist");
  await expect(editor).toBeVisible({ timeout: 20_000 });
  // Sem espera nem gaveta: nada de "Abrindo o editor…"; a URL vira a do rascunho sem remontar.
  await expect(page.getByTestId("abrindo-editor")).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Adicionar músicas" })).toHaveCount(0);
  await expect(page).toHaveURL(VAZIA, { timeout: 20_000 });
  // Estado vazio sem texto explicativo: só a busca, os trilhos e o "faltam".
  await expect(page.getByText(/Busque abaixo|Toque em Adicionar músicas/)).toHaveCount(0);
  await expect(page.getByRole("searchbox", { name: "Buscar música para adicionar" })).toBeVisible();
  await expect(page.getByTestId("progresso-publicar")).toHaveText("Faltam 5 faixas para publicar");
  await foto(page, "v3-01-vazia", testInfo);

  // "+" nas capas dos trilhos: a faixa entra na lista e o + vira ✓ (desabilitado).
  const livres = editor.getByTestId(/^trilho-/).getByRole("button", { name: /^Adicionar /, disabled: false });
  for (let n = 1; n <= 5; n++) {
    await livres.first().click();
    await expect(page.getByTestId("faixa-editor")).toHaveCount(n);
  }
  await expect(editor.getByRole("button", { name: /já está na playlist$/ }).first()).toBeDisabled();
  await expect(page.getByTestId("publicar")).toBeVisible();
  await expect(page.getByTestId("progresso-publicar")).toHaveCount(0);
  // Linhas completas a 360+ px; sem X por linha (só a alça discreta).
  const primeiro = page.getByTestId("titulo-faixa-editor").first();
  expect((await primeiro.boundingBox())!.width).toBeGreaterThan(60);
  await expect(editor.getByRole("button", { name: /^Remover / })).toHaveCount(0);
  await foto(page, "v3-02-pronta", testInfo);

  // Reordenar pela alça (teclado).
  const antes = await titulos(page);
  const alca = page.getByRole("button", { name: new RegExp(`^Mover ${antes[4]}`) });
  await alca.focus();
  await alca.press("ArrowUp");
  await expect.poll(() => titulos(page)).toEqual([antes[0], antes[1], antes[2], antes[4], antes[3]]);
  const ordem = await titulos(page);

  // Remover pelas opções (⋯ aparece ao focar pelo teclado) e desfazer: volta à mesma posição.
  const opcoes = page.getByRole("button", { name: new RegExp(`^Opções de ${ordem[1]}`) });
  await opcoes.focus();
  await opcoes.press("Enter");
  await page.getByTestId("curadoria-remover").click();
  await expect.poll(() => titulos(page)).toEqual(ordem.filter((_, i) => i !== 1));
  await expect(page.getByTestId("progresso-publicar")).toHaveText("Falta 1 faixa para publicar");
  await expect(page.getByTestId("publicar")).toHaveCount(0);
  await foto(page, "v3-03-desfazer", testInfo);
  await page.getByTestId("desfazer").click();
  await expect.poll(() => titulos(page)).toEqual(ordem);

  // Segurar a linha também abre as opções.
  {
    const linha = page.getByTestId("faixa-editor").nth(2);
    await linha.scrollIntoViewIfNeeded();
    const caixa = (await linha.boundingBox())!;
    await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await expect(page.getByTestId("painel-curadoria")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("painel-curadoria")).toBeHidden();
  }

  // Publicar: a demonstração recusa (nada é gravado) e o aviso aparece.
  await page.getByTestId("publicar").click();
  await expect(editor.getByRole("alert")).toHaveText("Demonstração: a playlist não é publicada.");
});

test("editor logado: curadoria e Tema da semana", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await page.context().addCookies([{ name: "radioon_demo_editor", value: "1", url: baseURL! }]);
  await page.goto(PL);
  const editor = page.getByRole("main").getByTestId("editor-playlist");
  await expect(editor).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("textbox", { name: "Título da playlist" })).toHaveValue("Rascunho de teste");
  await expect.poll(() => titulos(page)).toEqual(["Madrugada no Convés", "Faróis", "Ondas curtas"]);
  await expect(page.getByTestId("progresso-publicar")).toContainText("Faltam 2 faixas para publicar");
  await foto(page, "editor-01-rascunho", testInfo);

  // Título: salvamento automático.
  await page.getByRole("textbox", { name: "Título da playlist" }).fill("Rascunho de teste editado");
  await expect(editor.getByTestId("estado-salvo")).toHaveText("Rascunho privado · salvo", { timeout: 10_000 });

  // Busca inline: o resultado já na playlist mostra ✓; o + adiciona no fim da lista.
  const busca = page.getByRole("searchbox", { name: "Buscar música para adicionar" });
  await busca.fill("Faróis");
  await expect(editor.getByRole("list", { name: "Resultados da busca" }).getByRole("button", { name: "Faróis já está na playlist" })).toBeDisabled();
  await busca.fill("Vitrola azul");
  await editor.getByRole("list", { name: "Resultados da busca" }).getByRole("button", { name: "Adicionar Vitrola azul", exact: true }).click();
  await expect.poll(() => titulos(page)).toEqual(["Madrugada no Convés", "Faróis", "Ondas curtas", "Vitrola azul"]);
  await foto(page, "editor-02-busca", testInfo);

  // Curadoria: destacar e nota.
  const opcoes = page.getByRole("button", { name: /^Opções de Ondas curtas/ });
  await opcoes.focus();
  await opcoes.press("Enter");
  const cura = page.getByRole("dialog", { name: "Ondas curtas" });
  await expect(cura).toBeVisible();
  await cura.getByTestId("curadoria-destacar").click();
  await expect(cura.getByTestId("curadoria-destacar")).toHaveAttribute("aria-pressed", "true");
  await cura.getByTestId("curadoria-nota").fill("Para a estrada.");
  await foto(page, "editor-03-curadoria", testInfo);
  await cura.getByTestId("curadoria-salvar-nota").click();
  await expect(cura).toBeHidden();
  const linha = page.getByTestId("faixa-editor").nth(2);
  await expect(linha.getByText("“Para a estrada.”")).toBeVisible();
  await expect(linha.getByLabel("Em destaque")).toBeVisible();

  // Tema da semana.
  const tema = page.getByTestId("marcar-tema").filter({ visible: true });
  await tema.scrollIntoViewIfNeeded();
  await expect(tema).toHaveAttribute("aria-pressed", "false");
  await tema.click();
  await expect(tema).toHaveAttribute("aria-pressed", "true");
  const chuva = page.getByTestId("clima-chuva").filter({ visible: true });
  await chuva.click();
  await expect(chuva).toHaveAttribute("aria-pressed", "true");
  await foto(page, "editor-04-final", testInfo);
});
