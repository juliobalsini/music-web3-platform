import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// #443: editor de stories v3. Fora de produção, o cookie radioon_demo_perfil abre o editor sem conta e "Publicar" só
// monta a imagem no aparelho (nada é enviado).

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

async function semViolacoes(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include("[data-testid=editor-story]").analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

async function arrastar(page: Page, de: { x: number; y: number }, ate: { x: number; y: number }) {
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(de.x + ((ate.x - de.x) * i) / 10, de.y + ((ate.y - de.y) * i) / 10);
  await page.mouse.up();
}

const centro = (b: { x: number; y: number; width: number; height: number }) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

async function abrir(page: Page, context: import("@playwright/test").BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  // Vale só o editor hidratado (com a capa da faixa carregada).
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });
  return editor;
}

test("Editor v3: abre com a música, troca estilo e fundo, texto no palco, figurinha, lixeira, desfazer e publicar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const editor = await abrir(page, context, baseURL);
  const palco = editor.getByTestId("editor-palco");
  const caixa = (await palco.boundingBox())!;
  expect(Math.abs(caixa.width / caixa.height - 9 / 16)).toBeLessThan(0.02);

  // Começa pela música, no estilo Capa; tocar alterna os 4 estilos.
  const musica = editor.getByTestId("musica-story");
  await expect(musica).toHaveAttribute("data-estilo", "0");
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeDisabled();
  await foto(page, "editor-v3-01-abertura", testInfo);
  await semViolacoes(page);
  await musica.click();
  await expect(musica).toHaveAttribute("data-estilo", "1");
  await musica.click();
  await expect(musica).toHaveAttribute("data-estilo", "2");

  // Tocar no fundo alterna (anunciado para leitores de tela).
  await page.mouse.click(caixa.x + caixa.width * 0.5, caixa.y + caixa.height * 0.12);
  await expect(editor.getByTestId("estado-palco")).toContainText("Fundo: Capa desfocada");
  await page.mouse.click(caixa.x + caixa.width * 0.5, caixa.y + caixa.height * 0.12);
  await expect(editor.getByTestId("estado-palco")).toContainText("Fundo: Marinho da marca");

  // Texto: digita direto no palco, barra com fonte, cor e fundo destacado.
  await page.getByRole("button", { name: "Texto", exact: true }).click();
  const campo = page.getByLabel("Texto do story");
  await expect(campo).toBeFocused();
  await campo.fill("Show hoje às 21h");
  await page.getByRole("radio", { name: "Mono" }).click();
  await expect(page.getByRole("radio", { name: "Mono" })).toHaveAttribute("aria-checked", "true");
  await expect(campo).toBeFocused();
  await page.getByRole("radio", { name: "Âmbar", exact: true }).click();
  await foto(page, "editor-v3-02-texto", testInfo);
  await semViolacoes(page);
  await page.getByRole("button", { name: "Pronto" }).click();
  const texto = editor.getByRole("button", { name: "Texto: Show hoje às 21h. Enter edita" });
  await expect(texto).toBeVisible();

  // Arrastar move; perto do centro, encaixa.
  const t0 = (await texto.boundingBox())!;
  await arrastar(page, centro(t0), { x: centro(t0).x + 4, y: centro(t0).y + 140 });
  const t1 = (await texto.boundingBox())!;
  expect(t1.y - t0.y).toBeGreaterThan(100);
  expect(Math.abs(centro(t1).x - (caixa.x + caixa.width / 2))).toBeLessThan(3);

  // Figurinha da marca e de música; uma vai para a lixeira e o Desfazer traz de volta.
  await page.getByRole("button", { name: "Figurinhas" }).click();
  const painel = page.getByRole("dialog", { name: "Figurinhas" });
  await expect(painel.getByRole("region", { name: "Marca" })).toBeVisible();
  await expect(painel.getByRole("region", { name: "Elementos de música" })).toBeVisible();
  await foto(page, "editor-v3-03-figurinhas", testInfo);
  await semViolacoes(page);
  await painel.getByRole("button", { name: "Ouça na radioOn" }).click();
  const fig = editor.getByRole("button", { name: "Figurinha Ouça na radioOn" });
  await expect(fig).toBeVisible();
  const f0 = (await fig.boundingBox())!;
  await arrastar(page, centro(f0), { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height * 0.95 });
  await expect(fig).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(fig).toBeVisible();

  // Modelo: aplica a cena pronta (editável) e o Desfazer volta.
  await page.getByRole("button", { name: "Modelos" }).click();
  await expect(page.getByRole("dialog", { name: "Modelos" }).getByRole("button", { name: /^Modelo / })).toHaveCount(6);
  await foto(page, "editor-v3-04-modelos", testInfo);
  await page.getByRole("button", { name: "Modelo Obrigado" }).click();
  await expect(editor.getByRole("button", { name: "Texto: obrigado. Enter edita" })).toBeVisible();
  await expect(fig).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(fig).toBeVisible();
  await expect(texto).toBeVisible();

  // Instagram: PNG 9:16 baixado (sem compartilhar nativo no navegador de teste).
  const baixar = page.waitForEvent("download");
  await page.getByTestId("exportar-instagram").click();
  const arquivo = await baixar;
  expect(arquivo.suggestedFilename()).toMatch(/^story-radioon.*\.png$/);

  // Publicar (modo de teste): monta a imagem 1080 × 1920 no aparelho.
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Story publicado")).toBeVisible({ timeout: 20_000 });
  await foto(page, "editor-v3-05-publicado", testInfo);
});

test("Editor v3: foto da galeria vira fundo e o PNG exportado tem 1080 × 1920", async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const editor = await abrir(page, context, baseURL);
  // PNG 2 × 2 gerado no navegador (a foto é lida só no aparelho).
  const png = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = c.height = 2;
    c.getContext("2d")!.fillRect(0, 0, 2, 2);
    return Array.from(new Uint8Array(await (await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/png"))).arrayBuffer()));
  });
  await editor.getByTestId("editor-foto-arquivo").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from(png) });
  await expect(editor.getByTestId("estado-palco")).toContainText("Fundo: Sua foto");
  const baixar = page.waitForEvent("download");
  await page.getByTestId("exportar-instagram").click();
  const caminho = await (await baixar).path();
  const fs = await import("node:fs/promises");
  const saida = await fs.readFile(caminho);
  // Cabeçalho IHDR: largura e altura em big-endian nos bytes 16–23.
  expect(saida.readUInt32BE(16)).toBe(1080);
  expect(saida.readUInt32BE(20)).toBe(1920);
});

// #498: dois dedos no cartão da música (toques reais via CDP, viewport de celular). Pinça amplia até 200 % e reduz até 40 %;
// o giro acompanha. Durante o gesto o item anda por transform direto (sem re-render); ao soltar, a cena guarda escala e giro.
test("Editor v3: pinça e giro com dois dedos no cartão da música, com limites de 40 % a 200 %", async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const editor = await abrir(page, context, baseURL);
  const item = editor.locator('[data-alvo="musica"]');
  const musica = editor.getByTestId("musica-story");
  await expect(musica).toHaveAttribute("style", /scale\(1\)/);
  const c = centro((await musica.boundingBox())!);
  const cdp = await context.newCDPSession(page);
  const quadros = process.env.GIF_DIR;
  let n = 0;
  const toque = (type: "touchStart" | "touchMove" | "touchEnd", pts: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map((p, id) => ({ x: Math.round(p.x), y: Math.round(p.y), id })) });
  async function pinca(r0: number, r1: number, giro: number, a0 = 0) {
    const pontos = (r: number, a: number) => [
      { x: c.x - r * Math.cos(a), y: c.y - r * Math.sin(a) },
      { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) },
    ];
    await toque("touchStart", pontos(r0, a0));
    for (let i = 1; i <= 12; i++) {
      await toque("touchMove", pontos(r0 + ((r1 - r0) * i) / 12, a0 + (giro * i) / 12));
      await page.waitForTimeout(30);
      if (i === 6) await expect(item).toHaveAttribute("style", /translate\(-?[\d.]+px/); // pintado direto, sem novo estado
      if (quadros) await page.screenshot({ path: `${quadros}/q${String(n++).padStart(3, "0")}.png` });
    }
    await toque("touchEnd", []);
  }
  // Abre bem mais que 200 %: para no limite; gira ~25°.
  await pinca(40, 160, (25 * Math.PI) / 180);
  await expect(musica).toHaveAttribute("style", /scale\(2\)/);
  const estilo = (await item.getAttribute("style")) ?? "";
  const rot = Number(/rotate\((-?[\d.]+)deg\)/.exec(estilo)?.[1]);
  expect(rot).toBeGreaterThan(15);
  expect(estilo).not.toMatch(/px/); // de volta ao transform do React
  // Fecha muito (na vertical, longe dos botões da lateral): para em 40 %.
  await pinca(150, 10, 0, Math.PI / 2);
  await expect(musica).toHaveAttribute("style", /scale\(0\.4\)/);
  if (quadros) await page.screenshot({ path: `${quadros}/q${String(n++).padStart(3, "0")}.png` });
  // Desfazer volta ao tamanho anterior (o gesto virou um passo).
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(musica).toHaveAttribute("style", /scale\(2\)/);
});
