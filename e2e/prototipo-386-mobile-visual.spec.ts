import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Checkpoint de design da #386 (rota só fora de produção): Enviar música em 4 etapas, editor de playlist inline
// e player com vinil atrás da capa. Prints a 360 px e no desktop, nos 3 temas; confere o essencial de cada tela.

const TEMAS = ["original", "grafite", "azul"] as const;
const LARGURAS = [
  { nome: "360", viewport: { width: 360, height: 780 } },
  { nome: "desktop", viewport: { width: 1280, height: 860 } },
] as const;
const TELAS = [
  { nome: "envio-1-audio", url: "?tela=envio&etapa=1" },
  { nome: "envio-1-vazio", url: "?tela=envio&etapa=1&vazio=1" },
  { nome: "envio-1-ep", url: "?tela=envio&etapa=1&modo=album" },
  { nome: "envio-2-capa", url: "?tela=envio&etapa=2" },
  { nome: "envio-3-detalhes", url: "?tela=envio&etapa=3" },
  { nome: "envio-4-direitos", url: "?tela=envio&etapa=4" },
  { nome: "playlist", url: "?tela=playlist" },
  { nome: "player-tocando", url: "?tela=player" },
  { nome: "player-pausado", url: "?tela=player&tocando=0" },
] as const;

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  // PRINTS_DIR (opcional, local): grava também em disco para subir na branch `prints`.
  const dir = process.env.PRINTS_DIR;
  const body = await page.screenshot(dir ? { path: `${dir}/${nome}.png` } : undefined);
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body, contentType: "image/png" });
}

test.describe.configure({ mode: "parallel" });

for (const t of TEMAS) {
  for (const l of LARGURAS) {
    test(`protótipos da #386 (${t}, ${l.nome})`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "android", "um projeto basta: a largura é fixada aqui");
      test.setTimeout(120_000);
      await page.setViewportSize(l.viewport);
      await page.addInitScript((v) => localStorage.setItem("radioon:prefs", JSON.stringify({ tema: v })), t);
      // Congela o giro para o print sair igual (o estado tocando/pausado continua no atributo).
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const s = document.createElement("style");
          s.textContent = "*{animation-duration:0s!important;transition-duration:0s!important}";
          document.head.appendChild(s);
        });
      });
      for (const tela of TELAS) {
        await page.goto(`/prototipo/386${tela.url}`);
        if (tela.nome.startsWith("envio")) {
          await expect(page.getByRole("navigation", { name: "Etapas do envio" })).toBeVisible({ timeout: 20_000 });
          await expect(page.locator('[aria-current="step"]')).toHaveCount(1);
        } else if (tela.nome === "playlist") {
          await expect(page.getByRole("switch", { name: /Tema da semana/ })).toBeVisible({ timeout: 20_000 });
          await expect(page.getByRole("progressbar", { name: "Faixas para publicar" })).toBeVisible();
        } else {
          const vinil = page.getByTestId("vinil");
          await expect(vinil).toBeVisible({ timeout: 20_000 });
          await expect(vinil).toHaveAttribute("data-tocando", tela.nome === "player-tocando" ? "true" : "false");
        }
        await page.waitForTimeout(300);
        await foto(page, `386-${tela.nome}-${l.nome}-${t}`, testInfo);
      }
    });
  }
}

test("envio: etapas avançam e Publicar só libera com os direitos confirmados", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "android", "um projeto basta");
  await page.goto("/prototipo/386?tela=envio&etapa=1");
  const continuar = page.getByRole("button", { name: "Continuar" });
  await expect(page.getByRole("heading", { name: "Escolha o áudio" })).toBeVisible({ timeout: 20_000 });
  await expect(async () => {
    await continuar.click();
    await expect(page.getByRole("heading", { name: "Capa" })).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await continuar.click();
  await expect(page.getByRole("radio", { name: "MPB" })).toBeChecked();
  await continuar.click();
  const publicar = page.getByRole("button", { name: "Publicar" });
  await expect(publicar).toBeDisabled();
  await page.getByRole("checkbox", { name: /Tenho os direitos/ }).check();
  await expect(publicar).toBeEnabled();
});
