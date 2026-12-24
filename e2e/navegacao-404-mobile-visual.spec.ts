import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { ligarNavLegada, usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Navegação limpa (#404) em emulação mobile, com a demonstração das prévias (faixas de 8 s em /demo/tom.wav).
// 1. Link do Player On abre direto a Rádio · 2. Uma camada de áudio · 3. Biblioteca sem "+" · 4. Sem pontos ·
// 5. Menu com carrossel de conexões.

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

test("2. uma camada de áudio: o story pausa o Player On e o devolve ao fechar; nunca dois áudios", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await rastrearAudios(page);
  await page.addInitScript(() => localStorage.setItem("radioon:prefs", JSON.stringify({ somStories: true, continua: true })));
  await page.goto("/");
  await page.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });

  // Navega sem recarregar (o player vive no layout) e abre um story com trecho de música.
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Explorar" }).click();
  await page.getByRole("button", { name: "Ver stories de Lia Norte" }).click();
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

test("3–5. Biblioteca sem +, sem pontos e menu com carrossel de conexões", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies([
    { name: "radioon_demo_menu", value: "1", url: baseURL! },
    { name: "radioon_demo_perfil", value: "1", url: baseURL! },
  ]);

  // 3. Biblioteca: tela de consumo, sem botão de criar playlist.
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { name: "Biblioteca", level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Criar playlist" })).toHaveCount(0);

  // 4. Sem pontos em nenhuma das telas principais.
  for (const rota of ["/", "/biblioteca", "/minha-radio", "/explorar"]) {
    await page.goto(rota);
    await expect(page.locator("main").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/\bpontos?\b/i).filter({ visible: true })).toHaveCount(0);
    await expect(page.getByText(/Meta de hoje|Como ganhar/)).toHaveCount(0);
  }

  // 5. Gaveta: carrossel de fotos de conexões (seguindo primeiro) e sem o item de texto "Seguindo".
  await page.getByTestId("menu-abrir").click();
  const gaveta = page.getByTestId("gaveta");
  await expect(gaveta).toBeVisible();
  const carrossel = gaveta.getByTestId("gaveta-conexoes");
  const links = carrossel.getByRole("link");
  await expect(links.first()).toBeVisible({ timeout: 10_000 });
  await expect(links.first()).toHaveAttribute("href", /^\/perfil\//);
  await expect(links.last()).toHaveText(/Ver todos/);
  await expect(gaveta.getByRole("navigation", { name: "Conta" }).getByRole("link")).toHaveText(["Seu perfil", "Seus números", "Configurações"]);
  await foto(page, "03-menu-conexoes", testInfo);
  const destino = await links.first().getAttribute("href");
  await links.first().click();
  await expect(page).toHaveURL(destino!);
});

/** Print de verificação: uma linha guia de 1 px na base do bloco "On" da logo, só no recorte do topo. */
async function guia(page: Page, y: number, nome: string, testInfo: TestInfo) {
  await page.evaluate((y) => {
    const l = document.createElement("div");
    l.id = "guia-base";
    l.style.cssText = `position:fixed;left:0;right:0;top:${y}px;height:1px;background:#ff2bd6;z-index:99999;pointer-events:none`;
    document.body.append(l);
  }, y);
  await testInfo.attach(`${testInfo.project.name}-404-${nome}`, { body: await page.screenshot({ clip: { x: 0, y: 0, width: page.viewportSize()!.width, height: 72 } }), contentType: "image/png" });
  await page.evaluate(() => document.getElementById("guia-base")?.remove());
}

for (const tema of ["original", "grafite", "azul"] as const) {
  test(`7. topo (#431): avatar 40 px e ☰ 28 px na base do bloco "On" da logo, 360 px e desktop (${tema})`, async ({ page, baseURL }, testInfo) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => {
      sessionStorage.setItem("radioon_abertura", "1");
      localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
    }, tema);
    const base = async () => {
      const logo = page.locator("header img:visible").first();
      const l = (await logo.boundingBox())!;
      return l.y + (l.height * 258) / 270; // ponto mais baixo da logo: base do bloco laranja "On"
    };
    const conferir = async (largura: string) => {
      // Deslogado: o traço de baixo do ☰ (56/256 acima do pé do ícone) na base do "On"; botão sem fundo visível.
      await page.context().clearCookies();
      await ligarNavLegada(page.context(), baseURL!);
      await page.goto("/biblioteca");
      const icone = page.getByTestId("menu-icone");
      await expect(icone).toBeVisible({ timeout: 20_000 });
      const i = (await icone.boundingBox())!;
      expect(Math.round(i.width)).toBe(28);
      expect(Math.abs(i.y + i.height - (i.height * 56) / 256 - (await base()))).toBeLessThanOrEqual(1);
      const botao = page.getByTestId("menu-abrir");
      expect(Math.round((await botao.boundingBox())!.width)).toBeGreaterThanOrEqual(44);
      await botao.hover();
      expect(await botao.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
      await page.mouse.move(0, 400);
      await foto(page, `07-topo-deslogado-${largura}-${tema}`, testInfo);
      await guia(page, await base(), `07-topo-deslogado-guia-${largura}-${tema}`, testInfo);
      // Logado: o pé do anel da foto 1–2 px abaixo da base do "On" (compensação óptica).
      await page.context().addCookies([{ name: "radioon_demo_menu", value: "1", url: baseURL! }]);
      await page.reload();
      const avatar = page.getByTestId("menu-avatar");
      await expect(avatar).toBeVisible({ timeout: 20_000 });
      const a = (await avatar.boundingBox())!;
      expect(Math.round(a.width)).toBe(40);
      const desce = a.y + a.height + 2 - (await base()); // + anel de 2 px por fora da foto
      expect(desce).toBeGreaterThanOrEqual(0.5);
      expect(desce).toBeLessThanOrEqual(2.5);
      expect(Math.round((await page.getByTestId("menu-abrir").boundingBox())!.height)).toBeGreaterThanOrEqual(44);
      await foto(page, `07-topo-logado-${largura}-${tema}`, testInfo);
      await guia(page, await base(), `07-topo-logado-guia-${largura}-${tema}`, testInfo);
    };
    await page.setViewportSize({ width: 360, height: 780 });
    await conferir("360");
    await page.setViewportSize({ width: 1280, height: 800 });
    await conferir("desktop");
  });
}

test("4b. menu sem Recompensas (#421): recompensa aparece no momento, não numa central", async ({ page, baseURL }, testInfo) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies([{ name: "radioon_demo_menu", value: "1", url: baseURL! }]);
  await page.goto("/biblioteca");
  await page.getByTestId("menu-abrir").click();
  const gaveta = page.getByTestId("gaveta");
  await expect(gaveta.getByRole("link", { name: "Seu perfil" })).toBeVisible({ timeout: 10_000 });
  await expect(gaveta.getByText("Recompensas")).toHaveCount(0);
  await expect(page.getByTestId("item-recompensas")).toHaveCount(0);
  await expect(page.getByTestId("selo-novo")).toHaveCount(0);
  await foto(page, "04-menu-sem-recompensas", testInfo);
});
