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

test("editor v2 (#337): rascunho vazio abre a gaveta; adicionar 5, reordenar, remover/desfazer e publicar", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  await page.context().addCookies([{ name: "radioon_demo_editor", value: "1", url: baseURL! }]);
  await page.goto(VAZIA);
  const editor = page.getByRole("main").getByTestId("editor-playlist");
  await expect(editor).toBeVisible({ timeout: 20_000 });
  // Playlist vazia: a gaveta abre sozinha.
  const gaveta = page.getByRole("dialog", { name: "Adicionar músicas" });
  await expect(gaveta).toBeVisible();
  const contador = gaveta.getByTestId("contador-gaveta");
  await expect(contador).toHaveText("0 adicionadas · faltam 5 para publicar");
  await foto(page, "v2-01-gaveta-vazia", testInfo);

  // Seleção múltipla sem fechar: + vira ✓; tocar de novo tira.
  const livres = gaveta.getByRole("button", { name: /^Adicionar /, pressed: false });
  for (let n = 1; n <= 5; n++) {
    await livres.first().click();
    await expect(contador).toHaveText(n === 5 ? "5 adicionadas · pronta para publicar" : `${n} ${n === 1 ? "adicionada" : "adicionadas"} · ${5 - n === 1 ? "falta 1" : `faltam ${5 - n}`} para publicar`);
  }
  const marcadas = gaveta.getByRole("button", { name: /^Adicionar /, pressed: true });
  await expect(marcadas).toHaveCount(5);
  await foto(page, "v2-02-gaveta-5", testInfo);
  await marcadas.first().click();
  await expect(contador).toHaveText("4 adicionadas · falta 1 para publicar");
  await gaveta.getByRole("button", { name: /^Adicionar /, pressed: false }).first().click();
  await expect(contador).toHaveText("5 adicionadas · pronta para publicar");

  // Abas: Tema da semana lista faixas das playlists marcadas (demo).
  await gaveta.getByRole("radio", { name: "Tema da semana" }).click();
  await expect(gaveta.getByRole("list", { name: "Tema da semana" })).toBeVisible();
  await gaveta.getByRole("radio", { name: "Curtidas" }).click();
  await expect(gaveta.getByText("As faixas que você curtir aparecem aqui.")).toBeVisible();
  await gaveta.getByTestId("concluir-gaveta").click();
  await expect(gaveta).toBeHidden();

  await expect(page.getByTestId("faixa-editor")).toHaveCount(5);
  await expect(page.getByTestId("progresso-publicar")).toContainText("Pronta para publicar");
  await expect(page.getByTestId("publicar")).toBeVisible();
  // Linhas completas a 360+ px: o título aparece inteiro (não é só capa e botões).
  const primeiro = page.getByTestId("titulo-faixa-editor").first();
  expect((await primeiro.boundingBox())!.width).toBeGreaterThan(60);
  await foto(page, "v2-03-lista", testInfo);

  // Reordenar pela alça (teclado).
  const antes = await titulos(page);
  const alca = page.getByRole("button", { name: new RegExp(`^Mover ${antes[4]}`) });
  await alca.focus();
  await alca.press("ArrowUp");
  await expect.poll(() => titulos(page)).toEqual([antes[0], antes[1], antes[2], antes[4], antes[3]]);
  const ordem = await titulos(page);

  // Remover (⋯ → Remover da playlist) e desfazer: volta à mesma posição.
  await page.getByRole("button", { name: new RegExp(`^Opções de ${ordem[1]}`) }).click();
  await page.getByTestId("curadoria-remover").click();
  await expect.poll(() => titulos(page)).toEqual(ordem.filter((_, i) => i !== 1));
  await expect(page.getByTestId("progresso-publicar")).toContainText("Falta 1 faixa para publicar");
  await expect(page.getByTestId("publicar")).toHaveCount(0);
  await foto(page, "v2-04-desfazer", testInfo);
  await page.getByTestId("desfazer").click();
  await expect.poll(() => titulos(page)).toEqual(ordem);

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
  await expect(page.getByRole("dialog", { name: "Adicionar músicas" })).toBeHidden();
  await expect(page.getByRole("textbox", { name: "Título da playlist" })).toHaveValue("Rascunho de teste");
  await expect.poll(() => titulos(page)).toEqual(["Madrugada no Convés", "Faróis", "Ondas curtas"]);
  await expect(page.getByTestId("progresso-publicar")).toContainText("Faltam 2 faixas para publicar");
  await foto(page, "editor-01-rascunho", testInfo);

  // Título: salvamento automático.
  await page.getByRole("textbox", { name: "Título da playlist" }).fill("Rascunho de teste editado");
  await expect(editor.getByTestId("estado-salvo")).toHaveText("Rascunho privado · salvo", { timeout: 10_000 });

  // Busca na gaveta: já na playlist não aparece.
  await page.getByTestId("adicionar-faixas").click();
  const gaveta = page.getByRole("dialog", { name: "Adicionar músicas" });
  await gaveta.getByRole("searchbox", { name: "Buscar faixa ou artista" }).fill("Vitrola azul");
  await gaveta.getByRole("button", { name: "Adicionar Vitrola azul", exact: true }).click();
  await expect(gaveta.getByRole("button", { name: "Adicionar Vitrola azul", exact: true })).toHaveAttribute("aria-pressed", "true");
  await gaveta.getByRole("button", { name: "Fechar" }).click();
  await expect.poll(() => titulos(page)).toEqual(["Madrugada no Convés", "Faróis", "Ondas curtas", "Vitrola azul"]);

  // Curadoria: destacar e nota.
  await page.getByRole("button", { name: /^Opções de Ondas curtas/ }).click();
  const cura = page.getByRole("dialog", { name: "Ondas curtas" });
  await expect(cura).toBeVisible();
  await cura.getByTestId("curadoria-destacar").click();
  await expect(cura.getByTestId("curadoria-destacar")).toHaveAttribute("aria-checked", "true");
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
  await expect(tema).toHaveAttribute("aria-checked", "false");
  await tema.click();
  await expect(tema).toHaveAttribute("aria-checked", "true");
  await foto(page, "editor-04-final", testInfo);
});
