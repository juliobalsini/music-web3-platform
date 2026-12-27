import { expect, test, type Page, type TestInfo } from "@playwright/test";

// #475: Navegação v3 (stories abrem pelas bolinhas da Rádio; sem gaveta ☰ nem Biblioteca).

// Navegação limpa (#404) em emulação mobile, com a demonstração das prévias (faixas de 8 s em /demo/tom.wav).
// 1. Link do Player On abre direto a Rádio · 2. Uma camada de áudio · 3. Biblioteca sem "+" · 4. Sem pontos ·
// 5. (menu ☰ e Biblioteca saíram com a v3).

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

test("2. uma camada de áudio: o story pausa o Player On e o devolve ao fechar; nunca dois áudios", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await rastrearAudios(page);
  await page.addInitScript(() => localStorage.setItem("radioon:prefs", JSON.stringify({ somStories: true, continua: true })));
  await page.context().addCookies([{ name: "radioon_demo_segue", value: "00000000-0000-4000-8000-000000000601", url: baseURL! }]);
  await page.goto("/");
  await page.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });

  // Abre um story com trecho de música pela bolinha da Rádio (o player vive no layout).
  await page.getByTestId("linha-artistas").filter({ visible: true }).getByRole("button", { name: "Ver stories de Lia Norte" }).click();
  const visor = page.getByRole("dialog", { name: "Stories de Lia Norte" });
  await expect(visor).toBeVisible();
  await expect(mini.getByRole("button", { name: "Tocar" })).toBeAttached({ timeout: 10_000 });
  await expect.poll(() => tocandoAgora(page), { timeout: 10_000 }).toBe(1);
  await foto(page, "02-story-pausa-player", testInfo);

  // Fechar o story (voltar do cartão): o Player On volta a tocar e nada fica tocando solto.
  await page.keyboard.press("Escape");
  await expect(visor).toBeHidden();
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1_500); // uma URL de prévia que chegasse depois de fechar não pode tocar
  expect(await tocandoAgora(page)).toBe(1);
});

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

test("3–4. sem pontos nas telas principais e sem botão de criar playlist em Explorar", async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  for (const rota of ["/", "/minha-radio", "/explorar", "/vibes"]) {
    await page.goto(rota);
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/\bpontos?\b/i).filter({ visible: true })).toHaveCount(0);
    await expect(page.getByText(/Meta de hoje|Como ganhar/)).toHaveCount(0);
  }
  await page.goto("/explorar");
  await expect(page.getByRole("link", { name: "Criar playlist" })).toHaveCount(0);
});
