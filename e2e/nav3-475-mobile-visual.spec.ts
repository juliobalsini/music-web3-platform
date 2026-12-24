import { expect, test } from "@playwright/test";

// #475 fatias 1–2: navegação v3 atrás do cookie `radioon_nav3`. Sem o cookie, a barra atual continua; com ele, 5 abas.
// Com PRINTS_DIR, grava os prints (3 temas) para o checkpoint de design.

const TEMAS = ["original", "grafite", "azul"] as const;
const TELAS = [
  ["01-radio", "/"],
  ["02-explorar", "/explorar"],
  ["04-vibes", "/vibes"],
  ["05-voce", "/voce"],
] as const;

async function preparar(page: import("@playwright/test").Page, baseURL: string, tema: string) {
  await page.addInitScript((t) => {
    sessionStorage.setItem("radioon_abertura", "1");
    localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
  }, tema);
  await page.context().addCookies([
    { name: "radioon_nav3", value: "1", url: baseURL },
    { name: "radioon_demo_menu", value: "1", url: baseURL },
  ]);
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
  for (const nome of ["Enviar música", "Criar playlist", "Story"]) await expect(folha.getByText(nome)).toBeVisible();
});

test("sem o cookie a barra atual não muda", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  await page.goto("/");
  await expect(page.getByTestId("nav-inferior").getByRole("link", { name: "Biblioteca" })).toBeVisible();
});

test("Rádio abre com as bolinhas de stories acima do Player On; Explorar sem a linha Stories", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/");
  const bolinhas = page.getByTestId("stories-bolinhas").filter({ visible: true });
  await expect(bolinhas).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("linha-artistas")).toHaveCount(0);
  const noAr = page.getByTestId("cartao-no-ar").filter({ visible: true });
  if (await noAr.count()) {
    await expect(noAr).toBeVisible();
    const [b, n] = [await bolinhas.boundingBox(), await noAr.boundingBox()];
    expect(b!.y).toBeLessThan(n!.y);
    // O Player On fica visível sem rolar.
    expect(n!.y).toBeLessThan(page.viewportSize()!.height);
  }
  await page.goto("/explorar");
  await expect(page.getByTestId("seus-salvos").filter({ visible: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("stories-linha")).toHaveCount(0);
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

test("Vibes mostra cards de música e Você traz perfil, números e configurações", async ({ page, baseURL }) => {
  await preparar(page, baseURL!, "original");
  await page.goto("/vibes");
  await expect(page.getByTestId("vibes-card").first()).toBeVisible({ timeout: 20_000 });
  expect(await page.getByTestId("vibes-card").count()).toBeGreaterThanOrEqual(2);
  await page.goto("/voce");
  for (const nome of ["Seu perfil", "Seus números", "Configurações"]) await expect(page.getByRole("link", { name: nome })).toBeVisible();
});

test("prints do checkpoint (3 temas)", async ({ page, baseURL }, testInfo) => {
  test.skip(!process.env.PRINTS_DIR, "só com PRINTS_DIR");
  await page.setViewportSize({ width: 360, height: 780 });
  for (const tema of TEMAS) {
    await preparar(page, baseURL!, tema);
    for (const [nome, rota] of TELAS) {
      await page.goto(rota);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${process.env.PRINTS_DIR}/${tema}-${nome}.png` });
    }
    await page.goto("/");
    await page.getByTestId("nav-criar").click();
    await page.screenshot({ path: `${process.env.PRINTS_DIR}/${tema}-03-folha-criar.png` });
  }
  void testInfo;
});
