import { expect, test } from "@playwright/test";

// #475: Navegação v3 é o padrão desde a fatia 3 (cookie `radioon_nav3=0` volta à barra anterior). /biblioteca vai a
// Explorar › Seus salvos. Com PRINTS_DIR, grava os prints (3 temas) e o 360×640 do Player On.

const TEMAS = ["original", "grafite", "azul"] as const;
const TELAS = [
  ["01-radio", "/"],
  ["02-explorar", "/explorar"],
  ["04-vibes", "/vibes"],
  ["05-voce", "/voce"],
  ["06-voce-gaveta", "/voce"],
] as const;

async function preparar(page: import("@playwright/test").Page, baseURL: string, tema: string) {
  await page.addInitScript((t) => {
    sessionStorage.setItem("radioon_abertura", "1");
    localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
  }, tema);
  await page.context().addCookies([{ name: "radioon_demo_menu", value: "1", url: baseURL }]);
}

test("barra v3: Rádio, Explorar, ＋, Vibes e Você; o ＋ abre a folha de criar", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/");
  const nav = page.getByTestId("nav-inferior");
  await expect(nav).toHaveAttribute("data-nav", "v3");
  for (const nome of ["Rádio", "Explorar", "Vibes", "Você"]) await expect(nav.getByRole("link", { name: nome })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Biblioteca" })).toHaveCount(0);
  await page.getByTestId("nav-criar").click();
  const folha = page.getByRole("dialog", { name: "Criar" });
  // #507: título "Criar" e só ícone + palavra.
  for (const nome of ["Música", "Playlist", "Story"]) await expect(folha.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await expect(folha.getByTestId(/^caminho-/)).toHaveCount(0);
});

test("padrão sem cookie: barra v3, topo só com a marca e /biblioteca leva a Você › Salvos", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.goto("/");
  await expect(page.getByTestId("nav-inferior")).toHaveAttribute("data-nav", "v3");
  await expect(page.getByRole("banner").getByRole("button", { name: /menu/i })).toHaveCount(0);
  await page.goto("/biblioteca");
  await expect(page).toHaveURL(/\/voce\/salvos$/);
  const salvos = page.getByTestId("seus-salvos").filter({ visible: true });
  await expect(salvos).toBeVisible({ timeout: 20_000 });
  // Visitante: convite discreto para entrar (sem convite para criar).
  await expect(salvos.getByRole("link", { name: "Entre para salvar o que curtir" })).toBeVisible();
  await page.goto("/voce");
  await expect(page.getByRole("link", { name: "Entrar" }).first()).toBeVisible();
});

test("Salvos com conta: suas playlists em Você › Salvos, sem botão de criar", async ({ page, baseURL }) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/voce/salvos");
  const salvos = page.getByTestId("seus-salvos").filter({ visible: true });
  await expect(salvos).toBeVisible({ timeout: 20_000 });
  await expect(salvos.getByTestId("salvos-suas-playlists")).toBeVisible();
  await expect(salvos.getByRole("button", { name: /criar/i })).toHaveCount(0);
  await expect(salvos.getByRole("link", { name: /criar/i })).toHaveCount(0);
});

test("com radioon_nav3=0 volta a barra anterior", async ({ page, baseURL }) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.context().addCookies([{ name: "radioon_nav3", value: "0", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByTestId("nav-inferior").getByRole("link", { name: "Biblioteca" })).toBeVisible();
});

test("360×640: o play do Player On aparece sem rolar, acima do mini player e da barra", async ({ page, baseURL }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await preparar(page, baseURL!, "original");
  await page.goto("/");
  const play = page.getByTestId("cartao-no-ar").filter({ visible: true }).getByTestId("play");
  await expect(play).toBeVisible({ timeout: 20_000 });
  await play.click(); // com a faixa tocando o mini player aparece: é o pior caso
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  const p = (await play.boundingBox())!;
  const nav = (await page.getByTestId("nav-inferior").boundingBox())!;
  const mini = page.getByTestId("mini-player").filter({ visible: true });
  const limite = (await mini.count()) ? (await mini.boundingBox())!.y : nav.y;
  expect(p.y + p.height).toBeLessThanOrEqual(Math.min(limite, nav.y));
  if (process.env.PRINTS_DIR) await page.screenshot({ path: `${process.env.PRINTS_DIR}/original-06-radio-360x640.png` });
  void testInfo;
});

test("Rádio abre com o Player On como âncora e a linha de stories em cartões abaixo; Explorar com Stories e sem Salvos", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/");
  await expect(page.getByTestId("stories-bolinhas")).toHaveCount(0);
  const noAr = page.getByTestId("cartao-no-ar").filter({ visible: true });
  if (await noAr.count()) {
    await expect(noAr).toBeVisible();
    // O Player On fica visível sem rolar.
    expect((await noAr.boundingBox())!.y).toBeLessThan(page.viewportSize()!.height);
  }
  await page.goto("/explorar");
  await expect(page.getByTestId("seus-salvos")).toHaveCount(0);
  await expect(page.getByTestId("stories-linha").filter({ visible: true })).toBeVisible({ timeout: 20_000 });
});

test("Vibes imersivo: card de ponta a ponta, sem topo nem mini player; ao sair, o topo volta", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/vibes");
  const card = page.getByTestId("vibes-card").first();
  await expect(card).toBeVisible({ timeout: 20_000 });
  const caixa = (await card.boundingBox())!;
  const navTopo = (await page.getByTestId("nav-inferior").boundingBox())!.y;
  expect(caixa.y).toBeLessThanOrEqual(1);
  expect(Math.abs(caixa.y + caixa.height - navTopo)).toBeLessThanOrEqual(2);
  await expect(page.locator(".topo-fixo")).toBeHidden();
  await expect(page.getByTestId("mini-player")).toBeHidden();
  await page.getByTestId("nav-inferior").getByRole("link", { name: "Rádio" }).click();
  await expect(page.locator(".topo-fixo")).toBeVisible();
});

test("Vibes mostra cards e Você abre o próprio perfil com a gaveta ☰ (#507)", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/vibes");
  await expect(page.getByTestId("vibes-card").first()).toBeVisible({ timeout: 20_000 });
  expect(await page.getByTestId("vibes-card").count()).toBeGreaterThanOrEqual(2);
  // Tocar em Você abre o perfil da conta (demo: Lia Norte); /voce também leva até ele.
  await page.getByTestId("nav-voce").click();
  await expect(page).toHaveURL(/\/perfil\/00000000-0000-4000-8000-000000000601$/);
  await expect(page.getByTestId("nav-voce")).toHaveAttribute("aria-current", "page");
  await page.goto("/voce");
  await expect(page).toHaveURL(/\/perfil\/00000000-0000-4000-8000-000000000601$/);
  // ☰ no topo direito do próprio perfil abre a gaveta.
  const abrir = page.getByRole("banner").getByTestId("menu-abrir");
  await expect(abrir).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(500); // hidratação
  await abrir.click();
  const gaveta = page.getByTestId("gaveta");
  for (const nome of ["Seus números", "Salvos", "Configurações", "Privacidade", "Termos"]) await expect(gaveta.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await expect(gaveta.getByRole("button", { name: "Sair" })).toBeVisible();
  await expect(gaveta.getByRole("link", { name: "Seu perfil" })).toHaveCount(0);
  // Em outras telas o topo fica só com a marca.
  await page.keyboard.press("Escape");
  await page.goto("/explorar");
  await expect(page.getByRole("banner").getByTestId("menu-abrir")).toHaveCount(0);
});

test("prints do checkpoint (3 temas)", async ({ page, baseURL }, testInfo) => {
  test.skip(!process.env.PRINTS_DIR, "só com PRINTS_DIR");
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 780 });
  for (const tema of TEMAS) {
    await preparar(page, baseURL!, tema);
    for (const [nome, rota] of TELAS) {
      await page.goto(rota);
      await page.waitForTimeout(1500);
      if (nome === "06-voce-gaveta") {
        await page.getByRole("banner").getByTestId("menu-abrir").click();
        await page.waitForTimeout(400);
      }
      await page.screenshot({ path: `${process.env.PRINTS_DIR}/${tema}-${nome}.png` });
    }
    await page.goto("/");
    await page.getByTestId("nav-criar").click();
    await page.screenshot({ path: `${process.env.PRINTS_DIR}/${tema}-03-folha-criar.png` });
  }
  void testInfo;
});
