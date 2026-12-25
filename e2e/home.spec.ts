import { expect, test } from "@playwright/test";

test("home carrega com a identidade visual do radioOn", async ({ page }) => {
  const resposta = await page.goto("/");
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveTitle("radioOn");

  // Fundo preto neutro #0b0b0d e logo do gramofone.
  const fundo = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(fundo).toBe("rgb(11, 11, 13)");
  await expect(page.getByRole("img", { name: "radioOn" }).first()).toBeVisible();

  // Play em destaque: botão (com faixas) ou marca inerte (sem faixas).
  await expect(page.getByTestId("visao-tudo").filter({ visible: true })).toBeVisible({ timeout: 20_000 }); // conteúdo em streaming
  await expect(page.locator("[data-testid=play]:visible, [data-testid=play-vazio]:visible").first()).toBeVisible();
});

// Navegação v3 (#475): sem menu ☰; o visitante chega ao login pela aba Você.
test("topo só tem logo; a aba Você do visitante leva ao login", async ({ page }) => {
  await page.goto("/");
  const topo = page.getByRole("banner");
  await expect(topo.getByRole("link", { name: "Entrar" })).toHaveCount(0);
  await expect(topo.getByTestId("selo-no-ar")).toHaveCount(0);
  await expect(page.getByTestId("menu-abrir")).toHaveCount(0);
  await page.getByTestId("nav-voce").click();
  await expect(page).toHaveURL(/\/login/);
  // O logo do cabeçalho volta ao início.
  await page.getByRole("link", { name: "radioOn, início" }).first().click();
  await expect(page).toHaveURL(/\/$/);
});

test("estado vazio: play inerte e convite ao artista (catálogo sem faixas)", async ({ page, baseURL }) => {
  // Cookie de teste: desliga o catálogo de demonstração (só tem efeito fora de produção).
  await page.context().addCookies([{ name: "radioon_sem_demo", value: "1", url: baseURL! }]);
  await page.goto("/");
  await expect(page.getByTestId("visao-tudo").filter({ visible: true })).toBeVisible({ timeout: 20_000 }); // conteúdo em streaming
  const vazio = page.locator("[data-testid=play-vazio]:visible");
  // Se o banco da prévia já tiver faixas reais, o estado vazio não existe: vale a Rádio com faixas.
  if (!(await vazio.first().isVisible())) {
    await expect(page.getByRole("region", { name: "No ar" })).toBeVisible();
    return;
  }
  // Sem faixa não há play.
  await expect(page.getByTestId("play")).toHaveCount(0);
  await expect(vazio).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByText("Nenhuma faixa ainda").first()).toBeVisible();
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Enviar primeira faixa" })).toHaveCount(0);
});

test("GET /api/health responde ok com o commit", async ({ request }) => {
  const resposta = await request.get("/api/health");
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()["content-type"]).toContain("application/json");
  const corpo = await resposta.json();
  expect(corpo.ok).toBe(true);
  expect("commit" in corpo).toBe(true);
  if (process.env.E2E_BASE_URL) expect(typeof corpo.commit).toBe("string");
});

test("rotas de faixa sem armazenamento/sessão não quebram", async ({ request }) => {
  const play = await request.get("/api/tracks/not-a-uuid/play");
  expect(play.status()).toBe(404);
  const up = await request.post("/api/tracks/upload", { data: {} });
  expect([401, 503]).toContain(up.status());
});

test("página de login carrega e callback inválido volta ao login", async ({ page }) => {
  const r = await page.goto("/login");
  expect(r?.status()).toBe(200);
  // Só o visível: durante o streaming o formulário existe por instantes duplicado (oculto), antes da troca.
  await expect(page.getByLabel("E-mail").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Música para os melhores ouvintes.")).toBeVisible();
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/login\?erro=1/);
});

test("playlist inexistente dá 404 e /curador exige login", async ({ page }) => {
  await page.goto("/playlist/not-a-uuid");
  // Página em streaming: o status já saiu 200; o 404 aparece no conteúdo.
  await expect(page.getByText("Página não encontrada")).toBeVisible();
  await page.goto("/curador");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/enviar");
  // O login lembra o destino pedido.
  await expect(page).toHaveURL(/\/login\?next=%2Fenviar/);
  // Perfil de visitante não redireciona: mostra o convite com Entrar com Google.
  await page.goto("/minha-radio");
  await expect(page.getByRole("region", { name: "Entre na radioOn" })).toBeVisible({ timeout: 20_000 });
});

test("páginas legais são públicas, com contato; links no login", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Política de Privacidade" })).toBeVisible();
  await expect(page.getByRole("link", { name: "juliobalsini@gmail.com" }).first()).toBeVisible();
  await page.goto("/termos");
  await expect(page.getByRole("heading", { name: "Termos de Uso" })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("link", { name: "Termos" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Política de Privacidade" })).toBeVisible();
});
