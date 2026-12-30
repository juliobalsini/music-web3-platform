import { expect, test, type Page } from "@playwright/test";

// #506 Vibes v2: feed da plataforma com cards por tipo (música, story, artista, playlist), cada um com visual e ação
// próprios. Com PRINTS_DIR, grava os prints 360 px dos 4 tipos nos 3 temas e os quadros do deslize (GIF do checkpoint).

const TEMAS = ["original", "grafite", "azul"] as const;
const TIPOS = ["musica", "story", "artista", "playlist"] as const;

async function abrir(page: Page, baseURL: string, tema = "original") {
  await page.addInitScript((t) => {
    sessionStorage.setItem("radioon_abertura", "1");
    localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
  }, tema);
  await page.context().addCookies([{ name: "radioon_demo_menu", value: "1", url: baseURL }]);
  await page.goto("/vibes");
  await expect(page.getByTestId("vibes-card").first()).toBeVisible({ timeout: 20_000 });
}

/** Rola o feed até o 1º card do tipo e devolve o card. */
async function irPara(page: Page, tipo: string) {
  const card = page.locator(`[data-testid="vibes-card"][data-tipo="${tipo}"]`).first();
  await card.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(600);
  return card;
}

test("Vibes mistura os 4 tipos sem 3 iguais seguidos", async ({ page, baseURL }) => {
  await abrir(page, baseURL!);
  const tipos = await page.getByTestId("vibes-card").evaluateAll((els) => els.map((e) => e.getAttribute("data-tipo")));
  for (const t of TIPOS) expect(tipos).toContain(t);
  for (let i = 2; i < tipos.length; i++) expect(tipos[i] === tipos[i - 1] && tipos[i] === tipos[i - 2]).toBe(false);
});

test("cada tipo tem visual e ação próprios", async ({ page, baseURL }) => {
  await abrir(page, baseURL!);
  const largura = page.viewportSize()!.width;

  const musica = await irPara(page, "musica");
  await expect(musica.getByTestId("vibes-etiqueta")).toHaveText(/Novidade|Pra você/);
  // Capa quadrada centralizada (~72 % da largura), nunca a arte esticada em tela cheia.
  const capa = (await musica.locator("img, svg[data-testid='capa-gerada'], div.aspect-square").filter({ visible: true }).last().boundingBox())!;
  expect(capa.width).toBeLessThan(largura * 0.8);
  expect(Math.abs(capa.width - capa.height)).toBeLessThanOrEqual(2);
  for (const nome of ["Curtir", "Salvar", "Compartilhar"]) await expect(musica.getByRole("button", { name: nome, exact: true })).toBeVisible();

  const story = await irPara(page, "story");
  await expect(story.getByTestId("vibes-story-barras")).toBeVisible();
  await expect(story.getByTestId("vibes-etiqueta")).toHaveText(/Story · /);

  const artista = await irPara(page, "artista");
  await expect(artista.getByTestId("vibes-etiqueta")).toHaveText("Artista para conhecer");
  await expect(artista.getByText("Mais ouvida:")).toBeVisible();
  await expect(artista.getByTestId("botao-seguir")).toBeVisible();
  await expect(artista.getByRole("link", { name: "Ver perfil" })).toBeVisible();

  const playlist = await irPara(page, "playlist");
  await expect(playlist.getByTestId("vibes-etiqueta")).toHaveText("Playlist");
  await expect(playlist.getByRole("link", { name: "Abrir" })).toBeVisible();
  await expect(playlist.getByRole("button", { name: "Salvar" })).toBeVisible();
});

test("prints do checkpoint #506 (4 tipos × 3 temas + quadros do deslize)", async ({ page, baseURL }) => {
  test.skip(!process.env.PRINTS_DIR, "só com PRINTS_DIR");
  test.setTimeout(180_000);
  const dir = process.env.PRINTS_DIR;
  await page.setViewportSize({ width: 360, height: 780 });
  for (const tema of TEMAS) {
    await abrir(page, baseURL!, tema);
    for (const tipo of TIPOS) {
      await irPara(page, tipo);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${dir}/${tema}-${tipo}.png` });
    }
  }
  // Quadros do deslize (viram GIF fora do teste): rolagem suave do 1º ao 4º card.
  await abrir(page, baseURL!);
  const feed = page.getByTestId("vibes-feed");
  const altura = await feed.evaluate((el) => el.clientHeight);
  let q = 0;
  for (let card = 0; card < 4; card++) {
    for (let passo = 0; passo < 8; passo++) {
      await feed.evaluate((el, y) => el.scrollTo({ top: y, behavior: "instant" }), Math.round(altura * (card + passo / 8)));
      await page.screenshot({ path: `${dir}/deslize-${String(q++).padStart(3, "0")}.png` });
    }
    await feed.evaluate((el, y) => el.scrollTo({ top: y, behavior: "instant" }), altura * (card + 1));
    await page.waitForTimeout(500);
    for (let pausa = 0; pausa < 6; pausa++) await page.screenshot({ path: `${dir}/deslize-${String(q++).padStart(3, "0")}.png` });
  }
});
