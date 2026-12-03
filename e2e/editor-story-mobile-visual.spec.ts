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
  await expect(page.getByRole("button", { name: "Adicionar texto" })).toBeVisible();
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

// #249 fatia 2: foto da galeria no palco, arrastar, 5 filtros (prévia por SVG, mesma matriz no canvas) e lixeira.
test("Editor de story: foto da galeria com filtros, arrastar e publicar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });
  const palco = editor.getByTestId("editor-palco");
  const caixa = (await palco.boundingBox())!;

  await expect(page.getByRole("button", { name: "Adicionar foto" })).toBeVisible();
  await editor.getByTestId("editor-foto-arquivo").setInputFiles("public/brand/cartao-marca.png");
  const img = page.getByRole("img", { name: /^Sua foto/ });
  await expect(img).toBeVisible();
  await expect(page.getByRole("button", { name: "Trocar foto" })).toBeVisible();

  // Filtros: 5 em linha, Original marcado; escolher P&B aplica o filtro na foto.
  await page.getByRole("button", { name: "Filtros da foto" }).click();
  const filtros = page.getByRole("radiogroup", { name: "Filtro da foto" }).getByRole("radio");
  await expect(filtros).toHaveText(["Original", "P&B", "Quente", "Frio", "Vintage"]);
  await expect(page.getByRole("radio", { name: "Original" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "P&B" }).click();
  await expect(page.getByRole("radio", { name: "P&B" })).toHaveAttribute("aria-checked", "true");
  expect(await img.evaluate((el) => getComputedStyle(el).filter)).toContain("story-filtro-pb");
  await page.getByRole("radio", { name: "Vintage" }).click();
  await foto(page, "editor-05-foto-filtro", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });

  // Arrastar move a foto.
  const f0 = (await img.boundingBox())!;
  const meio = { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
  await deslizar(page, meio, { x: meio.x, y: meio.y + 100 });
  const f1 = (await img.boundingBox())!;
  expect(f1.y - f0.y).toBeGreaterThan(60);

  // Soltar a foto na lixeira tira a foto.
  const f2 = (await img.boundingBox())!;
  await deslizar(page, { x: f2.x + f2.width / 2, y: f2.y + f2.height / 2 }, { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height * 0.95 });
  await expect(img).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar foto" })).toBeVisible();

  // Publicar com a foto (modo de teste: o WebP é montado no aparelho, com o filtro nos pixels); "Criar outro" limpa.
  await editor.getByTestId("editor-foto-arquivo").setInputFiles("public/brand/cartao-marca.png");
  await expect(img).toBeVisible();
  await page.getByRole("radio", { name: "Quente" }).click();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("region", { name: "Compartilhar" }).getByRole("button", { name: "Fechar painel" }).click();
  await page.getByRole("button", { name: "Criar outro" }).click();
  await expect(img).toHaveCount(0);
});

// #249 fatia 3: figurinha de música (faixa, trecho de 15 s, 3 estilos por toque) e fundo "Cor da capa".
test("Editor de story: figurinha de música com trecho, estilos e cor da capa", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Adicionar música" }).click();
  const seletor = page.getByRole("dialog", { name: "Escolher a música" });
  await expect(seletor).toBeVisible();
  const musicas = seletor.getByRole("list", { name: "Músicas" }).getByRole("button");
  await expect(musicas.first()).toBeVisible();
  // Busca sem resultado avisa; limpar volta a lista.
  await seletor.getByRole("searchbox", { name: "Buscar faixa ou artista" }).fill("zzzz-nada");
  await expect(seletor.getByText("Nenhuma faixa encontrada.")).toBeVisible();
  await seletor.getByRole("searchbox", { name: "Buscar faixa ou artista" }).fill("");
  const titulo = ((await musicas.first().locator("span.font-semibold").textContent()) ?? "").trim();
  await musicas.first().click();

  const trecho = page.getByRole("dialog", { name: "Escolher o trecho" });
  await expect(trecho.getByRole("slider", { name: "Início do trecho" })).toBeAttached();
  await expect(trecho.getByTestId("onda-trecho")).toBeVisible();
  await expect(trecho.getByRole("button", { name: "Ouvir o trecho" })).toBeVisible();
  await foto(page, "editor-06-trecho", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await trecho.getByRole("button", { name: "Usar este trecho" }).click();

  // Figurinha no palco; sem foto, o fundo vira a cor da capa.
  const figurinha = page.getByRole("button", { name: new RegExp(`^Música: ${titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
  await expect(figurinha).toBeVisible();
  await expect(figurinha).toHaveAttribute("aria-label", /Estilo cartão/);
  await expect(page.getByText("Fundo: Cor da capa")).toBeAttached();
  await foto(page, "editor-07-musica-cartao", testInfo);

  // Tocar troca o estilo: cartão → barra → vinil.
  const caixa = (await figurinha.boundingBox())!;
  await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await expect(figurinha).toHaveAttribute("aria-label", /Estilo barra/);
  const c2 = (await figurinha.boundingBox())!;
  await page.mouse.click(c2.x + c2.width / 2, c2.y + c2.height / 2);
  await expect(figurinha).toHaveAttribute("aria-label", /Estilo vinil/);
  await foto(page, "editor-08-musica-vinil", testInfo);
  await expect(page.getByRole("button", { name: "Trocar música" })).toBeVisible();

  // Publicar (modo de teste) com a figurinha desenhada na imagem.
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("region", { name: "Compartilhar" }).getByRole("button", { name: "Fechar painel" }).click();
  await page.getByRole("button", { name: "Criar outro" }).click();
  await expect(figurinha).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar música" })).toBeVisible();
});

// #249 fatia 4: figurinhas da marca (as dos comentários) e o painel de compartilhar ao publicar.
test("Editor de story: figurinhas da marca e compartilhar ao publicar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Adicionar figurinha" }).click();
  const folha = page.getByRole("region", { name: "Figurinhas" });
  await expect(folha.getByRole("button")).toContainText(["No repeat", "Que solo", "Hino", "Arrepiou"]);
  await folha.getByRole("button", { name: "Hino" }).click();
  const selo = page.getByRole("button", { name: /^Figurinha: Hino/ });
  await expect(selo).toBeVisible();
  await expect(folha).toHaveCount(0);

  // Tocar alterna contorno/cheio; arrastar move.
  const c = (await selo.boundingBox())!;
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await expect(selo).toHaveAttribute("aria-label", /cheia/);
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2 + i * 15);
  await page.mouse.up();
  expect((await selo.boundingBox())!.y - c.y).toBeGreaterThan(60);
  await foto(page, "editor-09-figurinha", testInfo);

  // Publicar abre o compartilhar (Instagram com o cartão 9:16).
  await page.getByRole("button", { name: "Publicar" }).click();
  const painel = page.getByRole("region", { name: "Compartilhar" });
  await expect(painel).toBeVisible({ timeout: 20_000 });
  await expect(painel.getByRole("button", { name: "Instagram" })).toBeVisible();
  await foto(page, "editor-10-compartilhar", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await painel.getByRole("button", { name: "Fechar painel" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible();
  await page.getByRole("button", { name: "Criar outro" }).click();
  await expect(selo).toHaveCount(0);
});
