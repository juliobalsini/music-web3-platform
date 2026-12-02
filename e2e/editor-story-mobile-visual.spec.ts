import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// #249 fatia 1: editor de story em tela cheia. Fora de produção, o cookie radioon_demo_perfil abre o editor sem conta
// e "Publicar" só monta a imagem no aparelho (nada é enviado).

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

async function deslizar(page: Page, de: { x: number; y: number }, ate: { x: number; y: number }) {
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(de.x + ((ate.x - de.x) * i) / 8, de.y + ((ate.y - de.y) * i) / 8);
  await page.mouse.up();
}

test("Editor de story: tocar escreve, deslizar troca o fundo, arrastar à lixeira apaga, publicar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  // Gestos só depois da hidratação (fontes carregadas e escala do palco medida). Durante o streaming da prévia pode
  // existir por instantes uma cópia oculta do editor: vale só a hidratada.
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });
  const palco = editor.getByTestId("editor-palco");
  await expect(page.getByText("Toque para escrever")).toBeVisible();
  const caixa = (await palco.boundingBox())!;
  // 9:16 e sem a barra de navegação por cima.
  expect(Math.abs(caixa.width / caixa.height - 9 / 16)).toBeLessThan(0.02);
  await foto(page, "editor-01-vazio", testInfo);

  // Deslizar troca o fundo (anunciado para leitores de tela). Longe da borda esquerda: na prévia, a barra da Vercel fica lá.
  const fundo0 = await palco.evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor);
  await deslizar(page, { x: caixa.x + caixa.width * 0.85, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.25, y: caixa.y + caixa.height * 0.3 });
  await expect(page.getByText("Fundo: Grafite")).toBeAttached();
  await deslizar(page, { x: caixa.x + caixa.width * 0.85, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.25, y: caixa.y + caixa.height * 0.3 });
  await deslizar(page, { x: caixa.x + caixa.width * 0.85, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.25, y: caixa.y + caixa.height * 0.3 });
  await expect(page.getByText("Fundo: Noite âmbar")).toBeAttached();
  expect(await palco.evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor)).not.toBe(fundo0);

  // Tocar cria o texto e abre a edição.
  await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height * 0.4);
  const campo = page.getByLabel("Texto do story");
  await expect(campo).toBeFocused();
  await campo.fill("Show hoje às 21h");
  await page.getByRole("button", { name: /^Letra: Clássica/ }).click();
  await page.getByRole("radio", { name: "Âmbar", exact: true }).click();
  await page.getByRole("button", { name: "Fundo de destaque" }).click();
  await foto(page, "editor-02-editando", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await page.getByRole("button", { name: "Pronto" }).click();
  const texto = page.getByRole("button", { name: "Editar texto: Show hoje às 21h" });
  await expect(texto).toBeVisible();
  await expect(texto).toContainText("SHOW HOJE ÀS 21H");
  await foto(page, "editor-03-texto", testInfo);

  // Arrastar move o texto.
  const t0 = (await texto.boundingBox())!;
  await deslizar(page, { x: t0.x + t0.width / 2, y: t0.y + t0.height / 2 }, { x: t0.x + t0.width / 2, y: t0.y + t0.height / 2 + 120 });
  const t1 = (await texto.boundingBox())!;
  expect(t1.y - t0.y).toBeGreaterThan(80);

  // Segundo texto (pelo botão) e apagar na lixeira.
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  await page.getByLabel("Texto do story").fill("apagar");
  await page.getByRole("button", { name: "Pronto" }).click();
  const outro = page.getByRole("button", { name: "Editar texto: apagar" });
  const o = (await outro.boundingBox())!;
  await deslizar(page, { x: o.x + o.width / 2, y: o.y + o.height / 2 }, { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height * 0.95 });
  await expect(outro).toHaveCount(0);
  await expect(texto).toBeVisible();

  // Publicar (modo de teste): monta o WebP 1080 × 1920 no aparelho.
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible({ timeout: 20_000 });
  await foto(page, "editor-04-publicado", testInfo);
});
