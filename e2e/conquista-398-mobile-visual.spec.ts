import { expect, test, type Page, type Route, type TestInfo } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Identidade intuitiva, fatia 3 (#398) em emulação mobile, com a demonstração das prévias (nada é gravado):
// celebração "Agora você é Playlister" uma vez só, e a confirmação do nome artístico no 1º envio.
// Cookies de teste (só fora de produção): `radioon_demo_menu=ouvinte|playlister` e `radioon_demo_envio=ouvinte`.

const TEMAS = ["original", "grafite", "azul"] as const;
const PUT = "/__teste-put";

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  const dir = process.env.PRINTS_DIR;
  const body = await page.screenshot(dir ? { path: `${dir}/${testInfo.project.name}-${nome}.png` } : undefined);
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body, contentType: "image/png" });
}

async function preparar(page: Page, tema = "") {
  await page.addInitScript((t) => {
    sessionStorage.setItem("radioon_abertura", "1");
    if (t) localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
  }, tema);
}

const menu = (page: Page, baseURL: string | undefined, valor: string) =>
  page.context().addCookies([{ name: "radioon_demo_menu", value: valor, url: baseURL! }]);

for (const t of TEMAS) {
  test(`celebração da conquista aparece uma vez só (${t})`, async ({ page, baseURL }, testInfo) => {
    test.setTimeout(90_000);
    await preparar(page, t);
    const aviso = page.getByTestId("aviso-conquista");

    // 1º acesso como ouvinte: o aparelho só registra, sem aviso.
    await menu(page, baseURL, "ouvinte");
    await page.goto("/");
    await expect(page.getByTestId("menu-avatar")).toBeVisible({ timeout: 20_000 });
    await page.waitForFunction(() => localStorage.getItem("radioon:papeis:demo-teo") !== null);
    await expect(aviso).toHaveCount(0);
    // #445: só ouvinte → sem rótulo no menu; a aba Criar mostra os dois caminhos.
    await page.getByTestId("menu-abrir").click();
    await expect(page.getByTestId("gaveta-conta")).toBeVisible();
    await expect(page.getByTestId("gaveta-papel")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Criar", exact: true }).click();
    const criar = page.getByRole("dialog", { name: "Criar" });
    await expect(criar.getByTestId("caminho-playlister")).toHaveText("vire playlister");
    await expect(criar.getByTestId("caminho-artista")).toHaveText("seu perfil de artista começa aqui");
    await criar.getByRole("button", { name: "Fechar" }).click();

    // Publicou a 1ª playlist pública: o servidor passa a derivar Playlister → aviso com o selo.
    await menu(page, baseURL, "playlister");
    await page.reload();
    await expect(aviso).toBeVisible({ timeout: 20_000 });
    await expect(aviso).toContainText("Agora você é Playlister");
    await expect(aviso.getByTestId("selo-playlister")).toBeVisible();
    await foto(page, `398-celebracao-${t}`, testInfo);
    await aviso.getByRole("button", { name: "Fechar aviso" }).click();
    await expect(aviso).toHaveCount(0);

    // Uma vez só: recarregar não repete.
    await page.reload();
    await expect(page.getByTestId("menu-avatar")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1000);
    await expect(aviso).toHaveCount(0);
    await page.getByTestId("menu-abrir").click();
    await expect(page.getByTestId("gaveta-papel")).toHaveText("Playlister");
    // #445: com Playlister conquistado, a linha "vire playlister" some; a de artista fica.
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Criar", exact: true }).click();
    const criar2 = page.getByRole("dialog", { name: "Criar" });
    await expect(criar2.getByTestId("caminho-artista")).toBeVisible();
    await expect(criar2.getByTestId("caminho-playlister")).toHaveCount(0);
  });
}

test("1º envio: confirma o nome artístico no próprio fluxo e o envia ao servidor", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const pedidos: Record<string, unknown>[] = [];
  const ok = (route: Route, json: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(json) });
  await page.route("**/api/tracks/upload", async (route) => {
    pedidos.push(route.request().postDataJSON());
    await ok(route, { trackId: "t1", uploadUrl: `${PUT}/audio`, contentType: "audio/wav", coverUploadUrl: null, coverContentType: null });
  });
  await page.route(`**${PUT}/**`, (route) => route.fulfill({ status: 200, body: "" }));
  await page.route("**/api/tracks/*/publish", (route) => ok(route, { ok: true }));

  await preparar(page);
  await page.context().addCookies([{ name: "radioon_demo_envio", value: "ouvinte", url: baseURL! }]);
  await page.goto("/enviar");
  const envio = page.getByTestId("envio-etapas");
  await expect(envio).toBeVisible({ timeout: 20_000 });

  // WAV curto (1 s de silêncio) gerado aqui.
  const n = 8000;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(n * 2, 40);
  await envio.getByTestId("entrada-audio").setInputFiles({ name: "primeira.wav", mimeType: "audio/wav", buffer: wav });
  await envio.getByTestId("usar-arte").click();
  await expect(envio.getByRole("textbox", { name: "Título" })).toHaveValue("Primeira");
  await expect(envio.getByTestId("cartao-montagem")).toContainText("Teo Sul");

  // Nome artístico nos detalhes: vazio, o Publicar explica o que falta.
  const nome = envio.getByRole("textbox", { name: "Nome artístico" });
  await expect(nome).toHaveValue("Teo Sul");
  await foto(page, "398-nome-artistico", testInfo);
  await nome.fill("   ");
  await envio.getByRole("checkbox", { name: /Tenho os direitos/ }).check();
  await page.getByTestId("publicar-envio").click();
  await expect(envio.getByText("Escreva seu nome artístico.")).toBeVisible();
  await nome.fill("Teo Sul Trio");
  await expect(envio.getByTestId("cartao-montagem")).toContainText("Teo Sul Trio");
  await page.getByTestId("publicar-envio").click();

  await expect(page.getByTestId("envio-concluido")).toBeVisible({ timeout: 20_000 });
  expect(pedidos[0]).toMatchObject({ title: "Primeira", artistName: "Teo Sul Trio" });
});
