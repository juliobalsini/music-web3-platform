import { expect, test, type BrowserContext, type Page, type TestInfo } from "@playwright/test";

// Issues #120 e #332 em emulação mobile: botão "Entrar com Google" nosso; no toque, prompt() do GIS (gaveta de contas
// do aparelho) com nonce; sem a gaveta, redirecionamento OAuth.
// O script do Google é trocado por um falso (page.route): o teste nunca fala com o Google. O cookie radioon_teste_gis
// libera o GIS fora da origem cadastrada e, só fora de produção, o servidor aceita o token "teste.google.ok" sem
// criar sessão (não chama o Supabase).

const PERFIL = "/perfil/00000000-0000-4000-8000-000000000201";

// prompt(): modo "ok" devolve o token (gaveta de contas confirmada); modo "nao" avisa que a gaveta não apareceu.
const GIS_FALSO = `
window.__gis = { prompts: 0, cancelamentos: 0, renders: 0, modo: "ok" };
window.google = { accounts: { id: {
  initialize(c) { window.__gis.config = c; },
  renderButton() { window.__gis.renders++; },
  prompt(aoMomento) {
    window.__gis.prompts++;
    if (window.__gis.modo === "nao") return aoMomento && aoMomento({ isNotDisplayed: () => true, isSkippedMoment: () => false });
    setTimeout(() => window.__gis.config.callback({ credential: window.__gis.token || "teste.google.ok" }), 50);
  },
  cancel() { window.__gis.cancelamentos++; },
} } };
`;

async function preparar(page: Page, context: BrowserContext, baseURL: string) {
  await context.addCookies([{ name: "radioon_teste_gis", value: "1", url: baseURL }]);
  await page.route("https://accounts.google.com/gsi/client", (r) => r.fulfill({ contentType: "text/javascript", body: GIS_FALSO }));
}

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

type Gis = { prompts: number; cancelamentos: number; renders: number; modo: string; config?: { client_id: string; nonce: string; use_fedcm_for_button?: boolean }; token?: string };
const gis = (page: Page) => page.evaluate(() => (window as unknown as { __gis?: Gis }).__gis ?? null);

test("Google no toque: /entrar com o mesmo conteúdo do painel, nonce em hash, erro e volta ao next", async ({ page, context, baseURL }, testInfo) => {
  await preparar(page, context, baseURL!);
  await page.goto("/entrar?next=%2Fexplorar");
  await expect(page.getByRole("heading", { name: "Entre na radioOn" })).toBeVisible({ timeout: 20_000 });
  const conteudo = page.getByTestId("conteudo-login").filter({ visible: true });
  await expect(conteudo.getByText("Música independente do mundo todo. Ouça, siga artistas e envie suas faixas.")).toBeVisible();
  const google = conteudo.getByRole("button", { name: "Entrar com Google" });
  await expect(google).toBeVisible({ timeout: 20_000 });
  // Script do Google carregado (preparado no carregamento), mas nada aberto sozinho.
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __gis?: Gis }).__gis), { timeout: 20_000 }).toBe(true);
  await expect(conteudo.getByText("ou", { exact: true })).toBeVisible();
  await expect(conteudo.getByRole("link", { name: "Termos" })).toBeVisible();
  await page.waitForTimeout(1_000);
  expect((await gis(page))?.prompts).toBe(0);
  expect((await gis(page))?.renders).toBe(0);
  await foto(page, "01-entrar", testInfo);

  // Token recusado: mensagem curta, segue na tela.
  await page.evaluate(() => ((window as unknown as { __gis: Gis }).__gis.token = "a.b.c"));
  await google.click();
  await expect(conteudo.getByRole("alert")).toContainText("Não foi possível entrar com Google");
  const g = await gis(page);
  expect(g?.prompts).toBe(1);
  expect(g?.config?.client_id).toMatch(/\.apps\.googleusercontent\.com$/);
  expect(g?.config?.nonce).toMatch(/^[0-9a-f]{64}$/);
  expect(g?.config && "use_fedcm_for_button" in g.config).toBe(false);
  await foto(page, "02-erro", testInfo);

  // Token aceito: recarrega no destino pedido.
  await page.evaluate(() => ((window as unknown as { __gis: Gis }).__gis.token = "teste.google.ok"));
  await google.click();
  await page.waitForURL((u) => u.pathname === "/explorar", { timeout: 20_000, waitUntil: "commit" });
});

test("Google no painel inferior: Seguir guarda a ação e volta ao perfil", async ({ page, context, baseURL }) => {
  await preparar(page, context, baseURL!);
  await page.goto(PERFIL);
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await page.locator("[data-testid=botao-seguir]:visible").click();
  const painel = page.getByRole("dialog", { name: "Entre na radioOn" });
  await expect(painel.getByText("Entre para seguir perfis e ver as novidades deles.")).toBeVisible();
  const pendente = await page.evaluate(() => localStorage.getItem("radioon_acao_pendente"));
  expect(JSON.parse(pendente!)).toMatchObject({ acao: "seguir:00000000-0000-4000-8000-000000000201", destino: PERFIL });
  await page.evaluate(() => ((window as unknown as { __antes?: boolean }).__antes = true));
  await painel.getByRole("button", { name: "Entrar com Google" }).click();
  // Durante a navegação o evaluate falha: conta como "ainda não recarregou".
  await expect.poll(() => page.evaluate(() => (window as unknown as { __antes?: boolean }).__antes ?? false).catch(() => true), { timeout: 20_000 }).toBe(false);
  expect(new URL(page.url()).pathname).toBe(PERFIL);

  // Fechar o painel sem entrar desiste da ação (espera a tela recarregada hidratar antes de tocar).
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await expect(async () => {
    if (!(await painel.isVisible())) await page.locator("[data-testid=botao-seguir]:visible").click();
    await expect(painel).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("radioon_acao_pendente"))).toBeNull();
});

test("Visitante abre o app sem nenhum convite automático do Google", async ({ page, context, baseURL }) => {
  test.setTimeout(60_000);
  await preparar(page, context, baseURL!);
  await page.goto("/explorar");
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await page.waitForTimeout(4_000);
  expect((await gis(page))?.prompts ?? 0).toBe(0);
});

test("Gaveta do visitante: Continuar com Google abre a gaveta de contas só no toque", async ({ page, context, baseURL }, testInfo) => {
  await preparar(page, context, baseURL!);
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  const gaveta = page.getByRole("dialog", { name: "Menu" });
  const botao = gaveta.getByRole("button", { name: "Continuar com Google" });
  await expect(botao).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __gis?: Gis }).__gis), { timeout: 20_000 }).toBe(true);
  expect((await gis(page))?.prompts).toBe(0);
  await foto(page, "gaveta-google", testInfo);
  await page.evaluate(() => ((window as unknown as { __antes?: boolean }).__antes = true));
  await botao.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __antes?: boolean }).__antes ?? false).catch(() => true), { timeout: 20_000 }).toBe(false);
});

test("Gaveta de contas não apareceu: cai no redirecionamento OAuth, sem loop", async ({ page, context, baseURL }) => {
  await preparar(page, context, baseURL!);
  // Nunca sair para o Supabase/Google de verdade.
  await page.route(/\/auth\/v1\/authorize|accounts\.google\.com\/o\/oauth2/, (r) => r.fulfill({ contentType: "text/html", body: "<p>oauth</p>" }));
  await page.goto("/entrar?next=%2Fexplorar");
  const conteudo = page.getByTestId("conteudo-login").filter({ visible: true });
  const google = conteudo.getByRole("button", { name: "Entrar com Google" });
  await expect(google).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __gis?: Gis }).__gis), { timeout: 20_000 }).toBe(true);
  await page.evaluate(() => ((window as unknown as { __gis: Gis }).__gis.modo = "nao"));
  await google.click();
  await page.waitForURL((u) => /\/authorize/.test(u.pathname) || u.searchParams.get("erro") === "google" || u.hostname !== new URL(baseURL!).hostname, {
    timeout: 20_000,
    waitUntil: "commit",
  });
});
