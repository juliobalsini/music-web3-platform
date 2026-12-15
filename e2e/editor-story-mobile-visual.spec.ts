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
  await deslizar(page, { x: caixa.x + caixa.width * 0.7, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.2, y: caixa.y + caixa.height * 0.3 });
  await expect(page.getByText("Fundo: Grafite")).toBeAttached();
  await deslizar(page, { x: caixa.x + caixa.width * 0.7, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.2, y: caixa.y + caixa.height * 0.3 });
  await deslizar(page, { x: caixa.x + caixa.width * 0.7, y: caixa.y + caixa.height * 0.3 }, { x: caixa.x + caixa.width * 0.2, y: caixa.y + caixa.height * 0.3 });
  await expect(page.getByText("Fundo: Noite âmbar")).toBeAttached();
  expect(await palco.evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el).backgroundColor)).not.toBe(fundo0);

  // Tocar cria o texto e abre a edição.
  await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height * 0.4);
  const campo = page.getByLabel("Texto do story");
  await expect(campo).toBeFocused();
  // #387: digitação direto no palco (sem caixa nem placeholder), estilos e cores em barras.
  await expect(campo).not.toHaveAttribute("placeholder", /.+/);
  await campo.fill("Show hoje às 21h");
  await page.getByRole("radio", { name: "Forte" }).click();
  await expect(page.getByRole("radio", { name: "Forte" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "Âmbar", exact: true }).click();
  await foto(page, "editor-02-editando", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await page.getByRole("button", { name: "Concluir" }).click();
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
  await page.getByRole("radio", { name: "Marca-texto" }).click();
  await page.getByRole("button", { name: "Concluir" }).click();
  const outro = page.getByRole("button", { name: "Editar texto: apagar" });
  const o = (await outro.boundingBox())!;
  await deslizar(page, { x: o.x + o.width / 2, y: o.y + o.height / 2 }, { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height * 0.95 });
  await expect(outro).toHaveCount(0);
  await expect(texto).toBeVisible();
  // Desfazer traz de volta o que foi para a lixeira.
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(outro).toBeVisible();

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

// #249 fatia 3 + #387: música com trecho, cartão em 3 tamanhos, cor por toque e fundo "Cor da capa".
test("Editor de story: música com trecho, tamanho do cartão e cor da capa", async ({ page, context, baseURL }, testInfo) => {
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
  const tamanhos = trecho.getByRole("radiogroup", { name: "Tamanho do cartão" }).getByRole("radio");
  await expect(tamanhos).toHaveText(["Pequeno", "Médio", "Grande"]);
  await expect(trecho.getByRole("radio", { name: "Médio" })).toHaveAttribute("aria-checked", "true");
  await trecho.getByRole("radio", { name: "Grande" }).click();
  await foto(page, "editor-06-trecho", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await trecho.getByRole("button", { name: "Usar este trecho" }).click();

  // Cartão no palco; sem foto, o fundo vira a cor da capa.
  const cartao = page.getByRole("button", { name: new RegExp(`^Música: ${titulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
  await expect(cartao).toBeVisible();
  await expect(cartao).toHaveAttribute("aria-label", /Cartão grande/);
  await expect(page.getByText("Fundo: Cor da capa")).toBeAttached();
  await foto(page, "editor-07-musica-grande", testInfo);

  // Tocar troca a cor do cartão; trocar a música permite outro tamanho.
  const c1 = (await cartao.boundingBox())!;
  await page.mouse.click(c1.x + c1.width / 2, c1.y + c1.height / 2);
  await expect(cartao).toHaveAttribute("aria-label", /troca a cor/);
  await page.getByRole("button", { name: "Trocar música" }).click();
  await page.getByRole("radio", { name: "Pequeno" }).click();
  await page.getByRole("button", { name: "Usar este trecho" }).click();
  await expect(cartao).toHaveAttribute("aria-label", /Cartão pequeno/);
  await foto(page, "editor-08-musica-pequeno", testInfo);

  // Publicar (modo de teste) com o cartão desenhado na imagem.
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("region", { name: "Compartilhar" }).getByRole("button", { name: "Fechar painel" }).click();
  await page.getByRole("button", { name: "Criar outro" }).click();
  await expect(cartao).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar música" })).toBeVisible();
});

// #387: fluxo completo — texto direto no palco + figurinha do pacote radioOn + música, Desfazer e publicar (a imagem
// sai com as figurinhas desenhadas: o SVG da tela vira pixels).
test("Editor de story v2: texto, figurinha do pacote e música, publicar e compartilhar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeDisabled();

  // Texto: Aa abre o teclado direto no palco.
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  const campo = page.getByLabel("Texto do story");
  await expect(campo).toBeFocused();
  await page.keyboard.type("primeiro single sai sexta");
  await page.getByRole("slider", { name: "Tamanho do texto" }).fill("1.4");
  await foto(page, "editor-09-texto-direto", testInfo);
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page.getByRole("button", { name: "Editar texto: primeiro single sai sexta" })).toBeVisible();

  // Figurinhas: o pacote radioOn em grupos; tocar adiciona ao palco.
  await page.getByRole("button", { name: "Adicionar figurinha" }).click();
  const gaveta = page.getByRole("dialog", { name: "Figurinhas" });
  await expect(gaveta).toBeVisible();
  for (const nome of ["Novo single", "Ouça na radioOn", "Ao vivo", "Vinil", "Fone", "Cassete", "Microfone", "Onda sonora", "Equalizador", "Nota"])
    await expect(gaveta.getByRole("button", { name: nome, exact: true })).toBeVisible();
  await foto(page, "editor-10-gaveta", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await gaveta.getByRole("button", { name: "Novo single", exact: true }).click();
  await expect(gaveta).toHaveCount(0);
  const selo = page.getByRole("button", { name: /^Figurinha: Novo single/ });
  await expect(selo).toBeVisible();
  await expect(selo).toHaveAttribute("aria-label", /agora âmbar/);

  // Tocar alterna a cor; arrastar move (o estado só muda ao soltar).
  const c = (await selo.boundingBox())!;
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await expect(selo).toHaveAttribute("aria-label", /agora escuro/);
  await deslizar(page, { x: c.x + c.width / 2, y: c.y + c.height / 2 }, { x: c.x + c.width / 2, y: c.y + c.height / 2 + 110 });
  expect((await selo.boundingBox())!.y - c.y).toBeGreaterThan(60);

  // Mais um objeto e Desfazer tira o último passo.
  await page.getByRole("button", { name: "Adicionar figurinha" }).click();
  await page.getByRole("dialog", { name: "Figurinhas" }).getByRole("button", { name: "Vinil", exact: true }).click();
  const vinil = page.getByRole("button", { name: /^Figurinha: Vinil/ });
  await expect(vinil).toBeVisible();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(vinil).toHaveCount(0);
  await expect(selo).toBeVisible();

  // Música pela gaveta: abre a escolha da faixa e do trecho.
  await page.getByRole("button", { name: "Adicionar figurinha" }).click();
  await page.getByRole("dialog", { name: "Figurinhas" }).getByRole("button", { name: "Música com trecho" }).click();
  const seletor = page.getByRole("dialog", { name: "Escolher a música" });
  await seletor.getByRole("list", { name: "Músicas" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Usar este trecho" }).click();
  await expect(page.getByRole("button", { name: /^Música: / })).toBeVisible();
  await foto(page, "editor-11-composicao", testInfo);

  // Publicar abre o compartilhar (Instagram com o cartão 9:16).
  await page.getByRole("button", { name: "Publicar" }).click();
  const painel = page.getByRole("region", { name: "Compartilhar" });
  await expect(painel).toBeVisible({ timeout: 20_000 });
  await expect(painel.getByRole("button", { name: "Instagram" })).toBeVisible();
  await foto(page, "editor-12-compartilhar", testInfo);
  await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze().then((r) => {
    expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });
  await painel.getByRole("button", { name: "Fechar painel" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible();
  await page.getByRole("button", { name: "Criar outro" }).click();
  await expect(selo).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeDisabled();
});
