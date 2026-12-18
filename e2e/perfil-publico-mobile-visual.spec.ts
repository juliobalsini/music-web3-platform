import { expect, test } from "@playwright/test";

// Issue #125, item 2: perfil público com foto, selos e seguidores, sem estatísticas privadas.
// Dados: demonstração das prévias (Lia Norte: artista com foto; Clara Sintonia: playlister).
const LIA = "/perfil/00000000-0000-4000-8000-000000000601";
const CLARA = "/perfil/00000000-0000-4000-8000-000000000201";

test("perfil público: foto, selos, seguidores e nada das estatísticas privadas", async ({ page }, testInfo) => {
  await page.goto(LIA);
  await expect(page.getByRole("heading", { level: 1, name: "Lia Norte" }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('img[src="/demo/artista-lia.svg"]:visible').first()).toBeVisible();
  await expect(page.locator("[data-testid=selo-artista]:visible")).toHaveText("Artista");
  await expect(page.locator("[data-testid=seguidores]:visible")).toHaveText(/^\d+ seguidor(es)?$/);
  await expect(page.getByTestId("perfil-sonoro")).toHaveCount(0);
  await expect(page.getByTestId("meta")).toHaveCount(0);
  await testInfo.attach(`${testInfo.project.name}-perfil-publico-artista`, { body: await page.screenshot(), contentType: "image/png" });

  await page.goto(CLARA);
  await expect(page.getByRole("heading", { level: 1, name: "Clara Sintonia" }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-testid=selo-playlister]:visible")).toHaveText("Playlister");
  await expect(page.locator("[data-testid=seguidores]:visible")).toHaveText(/^\d+ seguidor(es)?$/);
});

// Issue #323: identidade (moods, Soa como com link), Ouça primeiro em cartão grande e ordem das seções.
test("perfil do artista: identidade, Ouça primeiro e ordem das seções", async ({ page }, testInfo) => {
  await page.goto(LIA);
  const main = page.getByRole("main");
  const ident = main.getByTestId("identidade-artista");
  await expect(ident).toBeVisible({ timeout: 20_000 });
  await expect(ident.getByTestId("mood-publico")).toHaveText(["noturno", "praia"]);
  await expect(ident.getByTestId("soa-como").getByRole("link", { name: "Maré Alta" })).toHaveAttribute("href", "/perfil/00000000-0000-4000-8000-000000000602");
  await expect(ident.getByTestId("soa-como")).toContainText("Nara Leão");
  const ouca = main.getByTestId("ouca-primeiro");
  await expect(ouca.getByRole("button", { name: /^Tocar / })).toBeVisible();
  // Identidade antes de Ouça primeiro; Sobre (se houver) por último.
  const topo = async (l: ReturnType<typeof main.getByTestId>) => (await l.boundingBox())?.y ?? 0;
  expect(await topo(ident)).toBeLessThan(await topo(ouca));
  await testInfo.attach(`${testInfo.project.name}-perfil-identidade`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
});

// Issue #274, fatia 2: topo de ponta a ponta também sem foto (capa automática) e Tocar ao lado de Seguir.
test("perfil do artista: topo sem foto com capa automática e Tocar toca as populares", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/perfil/00000000-0000-4000-8000-000000000603");
  const topo = page.locator("[data-testid=topo-foto]:visible");
  await expect(topo.getByRole("heading", { level: 1, name: "Duo Vitrola" })).toBeVisible({ timeout: 20_000 });
  await expect(topo.locator("img")).toHaveCount(0);
  await expect(topo.locator("svg").first()).toBeVisible();
  const tocar = page.locator("[data-testid=tocar-artista]:visible");
  await expect(tocar).toHaveAccessibleName("Tocar Duo Vitrola");
  await expect(async () => {
    await tocar.click();
    await expect(page.getByTestId("mini-player")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByTestId("mini-faixa")).toContainText("Duo Vitrola");
  await expect(tocar).toHaveAccessibleName("Pausar Duo Vitrola");
  await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 5_000 });
  await testInfo.attach(`${testInfo.project.name}-perfil-sem-foto-tocar`, { body: await page.screenshot(), contentType: "image/png" });
});

// Issue #274, fatia 3: ao rolar, o topo encolhe e o nome vai para a barra superior; prints com e sem foto nos 3 temas.
for (const tema of ["original", "grafite", "azul"] as const) {
  test(`perfil do artista: nome na barra ao rolar (${tema})`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await page.addInitScript((t) => localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t })), tema);
    for (const [caminho, nome, rotulo] of [
      [LIA, "Lia Norte", "com-foto"],
      ["/perfil/00000000-0000-4000-8000-000000000603", "Duo Vitrola", "sem-foto"],
    ] as const) {
      await page.goto(caminho);
      const topo = page.locator("[data-testid=topo-foto]:visible");
      await expect(topo.getByRole("heading", { level: 1, name: nome })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 10_000 });
      const barra = page.getByTestId("nome-na-barra");
      // Com o streaming, o React deixa por instantes uma cópia oculta do trecho antes da troca: esperar sobrar uma.
      await expect(barra).toHaveCount(1, { timeout: 10_000 });
      await expect(barra).not.toHaveAttribute("data-visivel");
      await testInfo.attach(`${testInfo.project.name}-perfil-${rotulo}-${tema}`, { body: await page.screenshot(), contentType: "image/png" });
      await page.mouse.wheel(0, 700);
      await expect(barra).toHaveAttribute("data-visivel", "", { timeout: 5_000 });
      await expect(barra).toHaveText(nome);
      await testInfo.attach(`${testInfo.project.name}-perfil-${rotulo}-${tema}-rolado`, { body: await page.screenshot(), contentType: "image/png" });
      await page.mouse.wheel(0, -2000);
      await expect(barra).not.toHaveAttribute("data-visivel", { timeout: 5_000 });
    }
  });
}

// #428: perfil corrido, sem abas e sem seletor de identidades; seção sem dado some; Seguir/Tocar/Compartilhar abaixo da frase.
test("perfil v3: página corrida com Faixas, Fãs, O que curte e Seguindo, sem abas", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto(LIA);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible({ timeout: 20_000 });
  await expect(main.getByRole("radiogroup", { name: "Identidades do perfil" })).toHaveCount(0);
  await expect(main.getByRole("tab")).toHaveCount(0);
  await expect(main.getByTestId("artistas-preferidos").getByRole("link").first()).toBeVisible();
  await expect(main.getByTestId("mais-tocadas").getByRole("button")).toHaveCount(5);
  await expect(main.getByTestId("mais-tocadas").getByRole("button").first()).toHaveAccessibleName(/^1\. Tocar /);
  await expect(main.getByTestId("seguindo").getByRole("link", { name: "Maré Alta" })).toHaveAttribute("href", "/perfil/00000000-0000-4000-8000-000000000602");
  const fas = main.getByTestId("fas");
  await expect(fas.getByRole("link")).toHaveCount(2);
  await expect(fas.getByRole("link").first()).toHaveAttribute("href", "/perfil/00000000-0000-4000-8000-000000000201");
  // Ações logo abaixo da frase: Seguir, Tocar, Compartilhar.
  const frase = main.getByTestId("bio-publica");
  const tocar = page.locator("[data-testid=tocar-artista]:visible");
  expect((await frase.boundingBox())!.y).toBeLessThan((await tocar.boundingBox())!.y);
  // Ordem: Faixas (Ouça primeiro) → Fãs → O que curte → Seguindo.
  const y = async (l: ReturnType<typeof main.getByTestId>) => (await l.boundingBox())!.y;
  expect(await y(main.getByTestId("ouca-primeiro"))).toBeLessThan(await y(fas));
  expect(await y(fas)).toBeLessThan(await y(main.getByTestId("artistas-preferidos")));
  expect(await y(main.getByTestId("artistas-preferidos"))).toBeLessThan(await y(main.getByTestId("seguindo")));
  // Visitante: nada de gestão nem "Seus números".
  await expect(main.getByTestId("seus-numeros")).toHaveCount(0);
  await expect(main.getByTestId("editar-perfil")).toHaveCount(0);
  await testInfo.attach(`${testInfo.project.name}-perfil-v3`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });

  // Duo Vitrola: só artista, sem lado de ouvinte → sem linhas vazias.
  await page.goto("/perfil/00000000-0000-4000-8000-000000000603");
  await expect(page.locator("[data-testid=topo-foto]:visible").getByRole("heading", { level: 1, name: "Duo Vitrola" })).toBeVisible({ timeout: 20_000 });
  await expect(main.getByTestId("fas")).toHaveCount(0);
  await expect(main.getByTestId("artistas-preferidos")).toHaveCount(0);
});

// #428 fatia 3: só playlister → Tocar toca a playlist em alta; prova social "N escutas geradas" (se houver escutas).
test("perfil do playlister: Tocar toca a playlist em alta e mostra escutas geradas", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.goto(CLARA);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Clara Sintonia" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-testid=escutas-geradas]:visible")).toHaveText(/[\d.]+ escutas? geradas?$/);
  const tocar = page.locator("[data-testid=tocar-artista]:visible");
  await expect(tocar).toHaveAccessibleName("Tocar Clara Sintonia");
  await expect(page.getByTestId("abertura")).toHaveCount(0, { timeout: 10_000 });
  await expect(async () => {
    await tocar.click();
    await expect(page.getByTestId("mini-player")).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 15_000 });
  await expect(tocar).toHaveAccessibleName("Pausar Clara Sintonia");
  await testInfo.attach(`${testInfo.project.name}-perfil-playlister-tocar`, { body: await page.screenshot(), contentType: "image/png" });
});
