import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Checkpoint de design da #387 (rota só fora de produção): editor de stories v2, pacote de figurinhas radioOn,
// cartão de música em 3 tamanhos e o mapa de ícones Phosphor. Prints a 360 px e no desktop, nos 3 temas.

const TEMAS = ["original", "grafite", "azul"] as const;
const LARGURAS = [
  { nome: "360", viewport: { width: 360, height: 780 } },
  { nome: "desktop", viewport: { width: 1280, height: 860 } },
] as const;
const TELAS = [
  { nome: "editor", url: "?tela=editor" },
  { nome: "texto", url: "?tela=texto" },
  { nome: "figurinhas", url: "?tela=figurinhas" },
  { nome: "composicao", url: "?tela=composicao" },
  { nome: "arrastando", url: "?tela=composicao&arrastando=1" },
  { nome: "musica-pequeno", url: "?tela=musica&tamanho=pequeno" },
  { nome: "musica-medio", url: "?tela=musica" },
  { nome: "musica-grande", url: "?tela=musica&tamanho=grande" },
  { nome: "pacote", url: "?tela=pacote" },
  { nome: "icones", url: "?tela=icones" },
] as const;

async function foto(page: Page, nome: string, testInfo: TestInfo, inteira = false) {
  // PRINTS_DIR (opcional, local): grava também em disco para subir na branch `prints`.
  const dir = process.env.PRINTS_DIR;
  const body = await page.screenshot({ fullPage: inteira, ...(dir ? { path: `${dir}/${nome}.png` } : {}) });
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body, contentType: "image/png" });
}

test.describe.configure({ mode: "parallel" });

for (const t of TEMAS) {
  for (const l of LARGURAS) {
    test(`protótipos da #387 (${t}, ${l.nome})`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "android", "um projeto basta: a largura é fixada aqui");
      test.setTimeout(120_000);
      await page.setViewportSize(l.viewport);
      await page.addInitScript((v) => localStorage.setItem("radioon:prefs", JSON.stringify({ tema: v })), t);
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const s = document.createElement("style");
          s.textContent = "*{animation-duration:0s!important;transition-duration:0s!important}";
          document.head.appendChild(s);
        });
      });
      for (const tela of TELAS) {
        await page.goto(`/prototipo/387${tela.url}`);
        if (tela.nome === "pacote") await expect(page.getByRole("heading", { name: "Pacote radioOn" })).toBeVisible({ timeout: 20_000 });
        else if (tela.nome === "icones") await expect(page.getByRole("table")).toBeVisible({ timeout: 20_000 });
        else {
          await expect(page.getByTestId("palco")).toBeVisible({ timeout: 20_000 });
          if (tela.nome === "texto") await expect(page.getByRole("textbox", { name: "Texto do story" })).toBeFocused();
          if (tela.nome === "figurinhas") await expect(page.getByRole("dialog", { name: "Figurinhas" })).toBeVisible();
          if (tela.nome === "arrastando") await expect(page.getByTestId("lixeira")).toBeVisible();
          if (tela.nome.startsWith("musica")) await expect(page.getByRole("radiogroup", { name: "Tamanho do cartão" })).toBeVisible();
        }
        await page.waitForTimeout(300);
        await foto(page, `387-${tela.nome}-${l.nome}-${t}`, testInfo, tela.nome === "pacote" || tela.nome === "icones");
      }
    });
  }
}

test("editor: texto direto na tela, figurinha, música, arrastar para a lixeira e desfazer", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "android", "um projeto basta");
  await page.goto("/prototipo/387?tela=editor");
  const palco = page.getByTestId("palco");
  await expect(palco).toBeVisible({ timeout: 20_000 });

  // Texto: Aa entra direto em digitação (sem formulário); Concluir põe o texto no palco.
  await expect(async () => {
    await page.getByRole("button", { name: "Texto" }).click();
    await expect(page.getByRole("textbox", { name: "Texto do story" })).toBeFocused({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.type("ouvindo no repeat");
  await page.getByRole("radio", { name: "Forte" }).click();
  await page.getByRole("button", { name: "Concluir" }).click();
  await expect(page.getByTestId("el-texto")).toHaveText("ouvindo no repeat");

  // Figurinha do pacote e música.
  await page.getByRole("button", { name: "Figurinhas" }).click();
  await page.getByRole("button", { name: "Vinil" }).click();
  await expect(page.getByTestId("el-objeto")).toBeVisible();
  await page.getByRole("button", { name: "Música" }).click();
  await page.getByRole("radio", { name: "Grande" }).click();
  await page.getByRole("button", { name: "Concluir música" }).click();
  await expect(page.getByTestId("el-musica")).toBeVisible();

  // Arrastar a figurinha até a lixeira apaga; Desfazer traz de volta.
  const caixa = (await palco.boundingBox())!;
  const vinil = (await page.getByTestId("el-objeto").boundingBox())!;
  await page.mouse.move(vinil.x + vinil.width / 2, vinil.y + vinil.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height * 0.7, { steps: 6 });
  await expect(page.getByTestId("lixeira")).toBeVisible();
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height * 0.95, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId("el-objeto")).toHaveCount(0);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByTestId("el-objeto")).toBeVisible();
});
