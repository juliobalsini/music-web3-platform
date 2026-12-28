import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// #387, fatia 3: figurinhas interativas. Editor (cookie radioon_demo_perfil: abre sem conta e não envia nada), enquete
// no story "Bem-vindo à rádio" da demonstração (votos simulados aqui: a prévia sem banco não grava) e contagem
// regressiva no destaque "Bastidores" de Clara Sintonia (lançamento daqui a 2 dias e 5 horas).

const LIA = "00000000-0000-4000-8000-000000000601";
const CLARA = "00000000-0000-4000-8000-000000000201";

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body: await page.screenshot(), contentType: "image/png" });
}

/** Bolinhas na Rádio (nav v3, #475): o cookie de teste segue a Lia, então a faixa de stories aparece. */
async function abrirRadio(page: Page, baseURL: string) {
  await page.context().addCookies([{ name: "radioon_demo_segue", value: LIA, url: baseURL }]);
}

async function semViolacoes(page: Page, seletor: string) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).include(seletor).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

test("Editor: enquete e contagem entram pelo pacote, com prévia ao digitar, e tocar reabre para editar", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
  await page.goto("/stories/novo");
  const editor = page.locator('[data-testid=editor-story][data-pronto="1"]');
  await expect(editor).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Figurinhas", exact: true }).click();
  await page.getByRole("dialog", { name: "Figurinhas" }).getByRole("button", { name: "Enquete", exact: true }).click();
  const painel = page.getByRole("dialog", { name: "Enquete" });
  await expect(painel.getByLabel("Pergunta")).toBeFocused();
  await painel.getByLabel("Pergunta").fill("Qual faixa abre o show?");
  await painel.getByLabel("Opção 1").fill("Maré");
  await painel.getByLabel("Opção 2").fill("Farol");
  await expect(painel.getByTestId("previa-interativo")).toContainText("Qual faixa abre o show?");
  await foto(page, "interativo-01-enquete-form", testInfo);
  await semViolacoes(page, "[data-testid=editor-story]");
  // Opção vazia não passa.
  await painel.getByLabel("Opção 2").fill("");
  await painel.getByRole("button", { name: "Pronto" }).click();
  await expect(painel).toBeVisible();
  await painel.getByLabel("Opção 2").fill("Farol");
  await painel.getByRole("button", { name: "Pronto" }).click();
  await expect(painel).toBeHidden();
  const noPalco = editor.getByRole("button", { name: /^Enquete: Qual faixa abre o show\? Maré ou Farol/ });
  await expect(noPalco).toBeVisible();
  await foto(page, "interativo-02-enquete-palco", testInfo);

  // Tocar reabre o formulário com o que já estava.
  const b = (await noPalco.boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.15);
  await expect(page.getByRole("dialog", { name: "Enquete" }).getByLabel("Opção 1")).toHaveValue("Maré");
  await page.getByRole("dialog", { name: "Enquete" }).getByRole("button", { name: "Cancelar" }).click();

  // Contagem: uma figurinha interativa por story (substitui a enquete).
  await page.getByRole("button", { name: "Figurinhas", exact: true }).click();
  await page.getByRole("dialog", { name: "Figurinhas" }).getByRole("button", { name: "Contagem regressiva", exact: true }).click();
  const cont = page.getByRole("dialog", { name: "Contagem regressiva" });
  await cont.getByLabel("Nome do lançamento").fill("Single Farol");
  const daqui3dias = await page.evaluate(() => {
    const d = new Date(Date.now() + 3 * 86400_000 + 120_000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  });
  await cont.getByLabel("Data e hora").fill(daqui3dias);
  // A prévia é decorativa para o leitor de tela (os campos já dizem tudo); confere pelo desenho.
  await expect(cont.getByTestId("previa-interativo").locator('svg[aria-label^="Lançamento de Single Farol em 3 dias, 0 horas"]')).toBeAttached();
  await foto(page, "interativo-03-contagem-form", testInfo);
  await semViolacoes(page, "[data-testid=editor-story]");
  await cont.getByRole("button", { name: "Pronto" }).click();
  await expect(editor.getByRole("button", { name: /^Contagem regressiva: Single Farol/ })).toBeVisible();
  await expect(editor.getByRole("button", { name: /^Enquete:/ })).toHaveCount(0);
  await foto(page, "interativo-04-contagem-palco", testInfo);

  // Desfazer volta para a enquete.
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(editor.getByRole("button", { name: /^Enquete:/ })).toBeVisible();
});

test("Visualizador: enquete recebe o voto, mostra o resultado e não vota de novo", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await abrirRadio(page, baseURL!);
  let posts = 0;
  await page.route("**/api/stories/*/enquete", async (route) => {
    if (route.request().method() === "POST") {
      posts++;
      expect(route.request().postDataJSON()).toEqual({ opcao: 0 });
      return route.fulfill({ json: { votos: [4, 1], meu: 0, dono: false } });
    }
    return route.fulfill({ json: { votos: [3, 1], meu: null, dono: false } });
  });
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Stories", exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Ver stories de radioOn" }).click();
  const visor = page.getByRole("dialog", { name: "Stories de radioOn" });
  await page.clock.pauseAt(new Date(Date.now() + 500));
  await expect(visor.getByText("Bem-vindo à rádio")).toBeVisible();
  const enquete = visor.getByRole("group", { name: "Enquete: Qual é o som de hoje?" });
  await expect(enquete.getByRole("button", { name: "Votar em Calmo" })).toBeVisible();
  // Antes de votar, o resultado fica escondido.
  await expect(enquete.getByText("75%")).toHaveCount(0);
  await foto(page, "interativo-05-enquete-visor", testInfo);

  // Relógio parado: sem quadros de animação, a checagem de "estável" do clique não termina (force pula só ela).
  await enquete.getByRole("button", { name: "Votar em Calmo" }).click({ force: true });
  await expect(enquete.getByRole("button", { name: "Calmo: 80%, seu voto" })).toBeVisible();
  await expect(enquete.getByRole("button", { name: "Agitado: 20%" })).toBeVisible();
  // O toque na enquete não avança o story.
  await expect(visor.getByText("Bem-vindo à rádio")).toBeVisible();
  await foto(page, "interativo-06-enquete-votada", testInfo);
  await enquete.getByRole("button", { name: "Agitado: 20%" }).click({ force: true });
  expect(posts).toBe(1);

});

test("Visualizador: enquete sem violações de acessibilidade (story pausado ao segurar)", async ({ page, baseURL }) => {
  await abrirRadio(page, baseURL!);
  await page.route("**/api/stories/*/enquete", (route) => route.fulfill({ json: { votos: [3, 1], meu: 0, dono: false } }));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Stories", exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Ver stories de radioOn" }).click();
  const visor = page.getByRole("dialog", { name: "Stories de radioOn" });
  // O axe usa temporizadores reais: segurar o palco pausa o story enquanto ele roda.
  const palco = (await visor.getByTestId("story-palco").boundingBox())!;
  await page.mouse.move(palco.x + palco.width / 2, palco.y + palco.height * 0.3);
  await page.mouse.down();
  await expect(visor.getByRole("button", { name: "Calmo: 75%, seu voto" })).toBeVisible();
  await semViolacoes(page, "[data-testid=story-palco]");
  await page.mouse.up();
});

test("Visualizador: contagem regressiva conta ao vivo no destaque", async ({ page }, testInfo) => {
  await page.clock.install();
  await page.goto(`/perfil/${CLARA}`);
  const destaques = page.getByTestId("destaques");
  await expect(destaques.getByRole("heading", { name: "Destaques" })).toBeVisible({ timeout: 20_000 });
  const visor = page.getByRole("dialog", { name: /Stories de Clara Sintonia/ });
  await expect(async () => {
    await destaques.getByRole("button", { name: "Ver destaque Bastidores" }).click();
    await expect(visor).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await page.clock.pauseAt(new Date(Date.now() + 500));
  const contagem = visor.getByRole("img", { name: /^Lançamento de Manhã no porto, vol\. 2 em 2 dias, (4|5) horas/ });
  await expect(contagem).toBeVisible();
  const antes = await contagem.getAttribute("aria-label");
  // Segurar pausa o story (senão ele avança antes do minuto passar); em dois passos para o React aplicar a pausa.
  const palco = (await visor.getByTestId("story-palco").boundingBox())!;
  await page.mouse.move(palco.x + palco.width / 2, palco.y + palco.height * 0.3);
  await page.mouse.down();
  await page.clock.runFor(400);
  await expect(visor.locator(".story-barra-ativa")).toHaveCSS("animation-play-state", "paused");
  await page.clock.runFor(61_000);
  await expect.poll(() => contagem.getAttribute("aria-label")).not.toBe(antes);
  await foto(page, "interativo-07-contagem-visor", testInfo);
});
