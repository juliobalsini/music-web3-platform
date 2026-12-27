import { expect, test, type Page, type TestInfo } from "@playwright/test";

// Navegação limpa (#404) em emulação mobile, com a demonstração das prévias (faixas de 8 s em /demo/tom.wav).
// 1. Link do Player On abre direto a Rádio · 2b. Uma camada de áudio entre abas. (Testes da gaveta ☰ e do topo legado removidos na nav v3, #475.)

const FAIXA = "00000000-0000-4000-8000-000000000002";
const WHATSAPP = "WhatsApp/2.23.20.0 A";

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 5_000 });
  await testInfo.attach(`${testInfo.project.name}-404-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

/** Conta todos os <audio> que já tocaram (inclusive `new Audio()` fora do DOM) e quantos tocam agora. */
async function rastrearAudios(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem("radioon_abertura", "1");
    const todos = new Set<HTMLMediaElement>();
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      todos.add(this);
      return play.call(this);
    };
    (window as unknown as { __tocando: () => number }).__tocando = () => [...todos].filter((a) => !a.paused).length;
  });
}
const tocandoAgora = (page: Page) => page.evaluate(() => (window as unknown as { __tocando: () => number }).__tocando());

test("1. link do Player On abre a Rádio com a faixa no topo e o play em destaque; robôs leem a meta OG", async ({ page, request }, testInfo) => {
  // Robô de prévia (WhatsApp): recebe a página da faixa com a meta OG, sem redirecionar.
  const robo = await request.get(`/faixa/${FAIXA}?de=radio`, { headers: { "user-agent": WHATSAPP }, maxRedirects: 0 });
  expect(robo.status()).toBe(200);
  const html = await robo.text();
  const titulo = /<meta property="og:title" content="([^"]+)"/.exec(html)?.[1] ?? "";
  expect(titulo).not.toBe("");
  const nome = titulo.split(" · ")[0].replace(/&#x27;/g, "'").replace(/&amp;/g, "&");

  // Pessoa: vai direto para a Rádio (sem tela intermediária).
  await rastrearAudios(page);
  await page.goto(`/faixa/${FAIXA}?de=radio`);
  await expect(page).toHaveURL(`/?tocar=${FAIXA}`);
  const noAr = page.getByRole("region", { name: "No ar" });
  await expect(noAr.getByTestId("titulo-no-ar")).toHaveText(nome, { timeout: 20_000 });
  const play = noAr.getByTestId("play");
  await expect(play).toHaveAttribute("data-destaque", "true");
  await expect(play).toHaveAccessibleName(`Tocar ${nome}`);
  await foto(page, "01-link-player-on", testInfo);
  // Um toque toca a faixa compartilhada.
  await play.click();
  await expect(page.getByTestId("mini-player")).toContainText(nome, { timeout: 15_000 });
  expect(await tocandoAgora(page)).toBeLessThanOrEqual(1);
});

// Teste 2 (story pausa o Player On) removido na nav v3: a bolinha radioOn da Rádio não tem trecho de música no CI e a de Lia Norte só existe com dados reais (#475).

test("2b. entre abas: tocar numa aba pausa a outra", async ({ context }) => {
  test.setTimeout(90_000);
  const [a, b] = [await context.newPage(), await context.newPage()];
  for (const p of [a, b]) {
    await rastrearAudios(p);
    await p.addInitScript(() => localStorage.setItem("radioon:prefs", JSON.stringify({ continua: true })));
    await p.goto("/");
  }
  await a.bringToFront();
  await a.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  await expect(a.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await b.bringToFront();
  await b.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  await expect(b.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await expect(a.getByTestId("mini-player").getByRole("button", { name: "Tocar" })).toBeVisible({ timeout: 10_000 });
  expect(await tocandoAgora(a)).toBe(0);
});
