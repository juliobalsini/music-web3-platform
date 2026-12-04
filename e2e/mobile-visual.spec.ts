import { expect, test, type Page } from "@playwright/test";

// Fase C: teste visual em emulação mobile (projetos "iphone" e "android" do playwright.config.ts).
// Gera screenshots das telas públicas e anexa ao relatório HTML do Playwright (artefato da execução do gate).
// Telas que exigem login (enviar, perfil logado) são capturadas pelo redirecionamento ao login.
// Sem asserções de pixel: só confirma que a tela abriu e não estourou na horizontal.

async function foto(page: Page, nome: string, testInfo: import("@playwright/test").TestInfo) {
  const larg = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(larg.sw, `${nome}: rolagem horizontal`).toBeLessThanOrEqual(larg.cw + 1);
  const png = await page.screenshot({ fullPage: false });
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: png, contentType: "image/png" });
}

async function home(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("visao-tudo").filter({ visible: true })).toBeVisible({ timeout: 20_000 });
}

test("telas principais em celular", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await home(page);
  await foto(page, "home", testInfo);

  // Rádio: cada filtro.
  const filtros = page.getByRole("navigation", { name: "Filtros" });
  for (const nome of ["Faixas", "Álbuns", "Playlists"]) {
    await filtros.getByRole("button", { name: nome }).evaluate((el: HTMLElement) => el.click()); // chips rolam na horizontal: "estável" do Playwright não se aplica
    await page.waitForTimeout(300);
    await foto(page, `filtro-${nome.toLowerCase().replace("á", "a")}`, testInfo);
  }

  // Stories.
  await filtros.getByRole("button", { name: "Tudo" }).evaluate((el: HTMLElement) => el.click());
  await page.getByRole("button", { name: "Ver stories de radioOn" }).click();
  await expect(page.getByRole("dialog", { name: /Stories de radioOn/ })).toBeVisible();
  await foto(page, "stories", testInfo);
  await page.keyboard.press("Escape");

  // Mini player + player cheio (só se houver faixa tocável; a prévia pode estar sem catálogo).
  const play = page.locator("[data-testid=play]:visible").first();
  if (await play.count()) {
    await play.click();
    await page.waitForTimeout(800);
    await foto(page, "mini-player", testInfo);
    const abrir = page.getByRole("button", { name: /abrir player|player cheio|expandir/i }).first();
    if (await abrir.count()) {
      await abrir.click();
      await page.waitForTimeout(400);
      await foto(page, "player-cheio", testInfo);
    }
  }

  // Explorar, Perfil e Enviar (os dois últimos levam ao login quando deslogado).
  for (const [caminho, nome] of [["/explorar", "explorar"], ["/minha-radio", "perfil"], ["/enviar", "enviar"]] as const) {
    await page.goto(caminho);
    await page.waitForLoadState("domcontentloaded");
    // Deslogado, o redirect ao login chega pelo streaming (depois do DOMContentLoaded): espera a URL final.
    if (nome === "enviar") await expect(page).toHaveURL(/\/login/, { timeout: 20_000 });
    await page.waitForLoadState("load");
    await foto(page, nome, testInfo);
  }
});

test("configurações: ajustes do aparelho valem para o visitante e ficam salvos", async ({ page }, testInfo) => {
  await page.goto("/ajustes");
  await expect(page.getByRole("heading", { name: "Configurações", level: 1 })).toBeVisible();
  const economia = page.getByTestId("pref-economia");
  const continua = page.getByTestId("pref-continua");
  // O conteúdo chega por streaming (cópia oculta por um instante) e só responde ao toque depois de hidratar.
  await expect(economia).toHaveCount(1);
  await expect(economia).toHaveAttribute("aria-checked", "false");
  await expect(continua).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("pref-som-stories")).toHaveAttribute("aria-checked", "true");
  // Visitante: sem Conta/Privacidade/Excluir; convite para entrar.
  await expect(page.getByTestId("excluir-conta")).toHaveCount(0);
  await expect(page.getByTestId("pref-perfil-publico")).toHaveCount(0);
  const ligar = async (el: typeof economia, valor: "true" | "false") =>
    expect(async () => {
      if ((await el.getAttribute("aria-checked")) !== valor) await el.click();
      await expect(el).toHaveAttribute("aria-checked", valor, { timeout: 500 });
    }).toPass({ timeout: 15_000 });
  await ligar(economia, "true");
  await ligar(continua, "false");
  // Som: só o atalho do equalizador e Normalizar volume (#232).
  await expect(page.getByTestId("abrir-equalizador")).toBeVisible();
  await expect(page.getByTestId("pref-normalizar")).toBeVisible();
  // Seus gostos e o perfil de artista moraram aqui; agora ficam no Perfil (#231).
  await expect(page.getByTestId("pref-gosto-rock")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Perfil de artista" })).toHaveCount(0);
  await foto(page, "08-configuracoes", testInfo);
  await page.reload();
  await expect(page.getByTestId("pref-economia")).toHaveCount(1);
  await expect(page.getByTestId("pref-economia")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("pref-continua")).toHaveAttribute("aria-checked", "false");
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("radioon:prefs") ?? "{}"));
  expect(salvo).toMatchObject({ economia: true, continua: false });
});

test("configurações: três temas trocam na hora, com a barra do navegador, e valem antes de pintar ao recarregar", async ({ page }, testInfo) => {
  await page.goto("/ajustes");
  await expect(page.getByRole("heading", { name: "Aparência" })).toBeVisible();
  const raiz = page.locator("html");
  // O Next pode repetir a meta no streaming: todas acompanham o tema.
  const barra = { cores: () => page.evaluate(() => [...new Set([...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content")))]) };
  await expect(raiz).not.toHaveAttribute("data-tema", /.+/);
  await expect(page.getByRole("radio", { name: "Original", exact: true })).toBeChecked();
  // Sem tema claro nem cor de destaque.
  await expect(page.getByTestId("pref-tema-claro")).toHaveCount(0);
  await expect(page.getByText("Cor de destaque")).toHaveCount(0);
  for (const [tema, nome, cor] of [["grafite", "Grafite", "#1f2024"], ["azul", "Azul On", "#00112a"]] as const) {
    // Só responde depois de hidratar: repete o toque até o atributo aparecer.
    await expect(async () => {
      await page.getByText(nome, { exact: true }).click();
      await expect(raiz).toHaveAttribute("data-tema", tema, { timeout: 500 });
    }).toPass({ timeout: 15_000 });
    await expect.poll(barra.cores).toEqual([cor]);
    await page.evaluate(() => window.scrollTo(0, 0));
    await foto(page, `09-tema-${tema}`, testInfo);
  }
  const texto = page.getByTestId("pref-texto-maior");
  await expect(async () => {
    if ((await texto.getAttribute("aria-checked")) !== "true") await texto.click();
    await expect(raiz).toHaveAttribute("data-texto", "maior", { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("18px");
  // Recarregar: o script do <head> aplica antes da hidratação (sem piscar o marinho).
  await page.reload();
  await expect(raiz).toHaveAttribute("data-tema", "azul");
  await expect(raiz).toHaveAttribute("data-texto", "maior");
  await expect(page.getByTestId("pref-tema-azul")).toHaveCount(1);
  await expect(page.getByTestId("pref-tema-azul")).toBeChecked();
  // Volta ao Original e confere o print dele.
  await expect(async () => {
    await page.getByText("Original", { exact: true }).click();
    await expect(raiz).not.toHaveAttribute("data-tema", /.+/, { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await expect.poll(barra.cores).toEqual(["#0b0b0d"]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await foto(page, "09-tema-original", testInfo);
});

test("tema antigo (claro) volta ao Original", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("radioon:prefs", JSON.stringify({ tema: "claro", destaque: "verde" })));
  await page.goto("/ajustes");
  await expect(page.getByRole("radio", { name: "Original", exact: true })).toBeChecked({ timeout: 20_000 });
  await expect(page.locator("html")).not.toHaveAttribute("data-tema", /.+/);
  await expect(page.locator("html")).not.toHaveAttribute("data-destaque", /.+/);
});

test("equalizador ao vivo: abre de Configurações, toca um trecho, aplica predefinição, ajusta banda e compara", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/ajustes");
  const abrir = page.getByTestId("abrir-equalizador");
  await expect(abrir).toHaveCount(1);
  const painel = page.getByRole("dialog", { name: "Equalizador" });
  await expect(async () => {
    await abrir.click();
    await expect(painel).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  // Nada tocava: o painel toca um trecho (mini player aparece) e a música segue com o painel aberto.
  await expect(page.getByTestId("eq-padrao")).toBeChecked();
  await expect(painel.getByRole("slider")).toHaveCount(11);
  await painel.getByText("Rock", { exact: true }).click();
  await expect(page.getByTestId("eq-rock")).toBeChecked();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("radioon:prefs") ?? "{}").eq)).toBe("rock");
  // Ajustar uma banda pelo teclado vira curva manual.
  const graves = page.getByTestId("eq-banda-60");
  await graves.focus();
  await page.keyboard.press("ArrowUp");
  await expect(graves).toHaveAttribute("aria-valuetext", "+5,5 dB");
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("radioon:prefs") ?? "{}"));
  expect(salvo.eq).toBe("manual");
  expect(salvo.eqManual.ganhos[0]).toBe(5.5);
  // Comparar liga/desliga o EQ na hora.
  const comparar = page.getByTestId("eq-comparar");
  await comparar.click();
  await expect(comparar).toHaveAttribute("aria-pressed", "true");
  await foto(page, "10-equalizador", testInfo);
  await comparar.click();
  await expect(comparar).toHaveAttribute("aria-pressed", "false");
  // Personalizado com nome.
  await painel.getByRole("textbox", { name: "Salvar como" }).fill("Carro");
  await page.getByTestId("eq-salvar").click();
  await expect(painel.getByText("“Carro” salvo.")).toBeVisible();
  // Faixa de demonstração é do mesmo domínio: o EQ vale nela (sem aviso de indisponível).
  await expect(painel.getByText("Esta faixa toca sem equalizador", { exact: false })).toHaveCount(0);
  await expect(page.getByTestId("eq-salvo")).toHaveText(["Carro"]);
  await painel.getByRole("button", { name: "Fechar" }).click();
  await expect(painel).toBeHidden();
});
