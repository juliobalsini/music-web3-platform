import { expect, test, type Page, type Route, type TestInfo } from "@playwright/test";

// Enviar música em 4 etapas (#386) em emulação mobile. A prévia não tem conta: o cookie de teste `radioon_demo_envio=1`
// (só fora de produção) abre /enviar como artista e as rotas de envio são simuladas aqui (page.route): nada chega ao banco
// nem ao bucket. Os áudios são WAV curtos gerados no próprio teste (onda e duração lidas no aparelho).

const PUT = "/__teste-put";

/** WAV mono 16 bits, 8 kHz, com um tom que cresce (a onda não sai plana). */
function wav(segundos: number, freq: number): Buffer {
  const taxa = 8000;
  const n = taxa * segundos;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(taxa, 24);
  b.writeUInt32LE(taxa * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / taxa) * 12000 * (0.2 + (0.8 * i) / n)), 44 + i * 2);
  return b;
}
const audio = (name: string, segundos = 2, freq = 220) => ({ name, mimeType: "audio/wav", buffer: wav(segundos, freq) });

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  const dir = process.env.PRINTS_DIR;
  const body = await page.screenshot(dir ? { path: `${dir}/${testInfo.project.name}-${nome}.png` } : undefined);
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body, contentType: "image/png" });
}

/** Simula as rotas do envio; devolve os corpos JSON recebidos e quantos PUTs/publicações houve. */
async function simularEnvio(page: Page) {
  const pedidos: Record<string, unknown>[] = [];
  const conta = { put: 0, publicar: 0 };
  const ok = (route: Route, json: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(json) });
  await page.route("**/api/tracks/upload", async (route) => {
    pedidos.push(route.request().postDataJSON());
    await ok(route, { trackId: "t1", uploadUrl: `${PUT}/audio`, contentType: "audio/wav", coverUploadUrl: `${PUT}/capa`, coverContentType: "image/jpeg" });
  });
  await page.route("**/api/albums/upload", async (route) => {
    const corpo = route.request().postDataJSON() as { faixas: unknown[]; cover: unknown };
    pedidos.push(corpo);
    await ok(route, {
      faixas: corpo.faixas.map((_, i) => ({ trackId: `a${i}`, uploadUrl: `${PUT}/a${i}`, contentType: "audio/wav" })),
      ...(corpo.cover ? { coverUploadUrl: `${PUT}/capa`, coverContentType: "image/jpeg" } : {}),
    });
  });
  await page.route(`**${PUT}/**`, async (route) => {
    conta.put += 1;
    await route.fulfill({ status: 200, body: "" });
  });
  await page.route("**/api/tracks/*/publish", async (route) => {
    conta.publicar += 1;
    await ok(route, { ok: true });
  });
  return { pedidos, conta };
}

/** Sem a abertura da marca (só aparece na 1ª visita da sessão) e com o tema pedido. */
async function preparar(page: Page, tema?: string) {
  await page.addInitScript((t) => {
    sessionStorage.setItem("radioon_abertura", "1");
    if (t) localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
  }, tema ?? "");
}

async function abrir(page: Page, baseURL: string | undefined) {
  await preparar(page);
  await page.context().addCookies([{ name: "radioon_demo_envio", value: "1", url: baseURL! }]);
  await page.goto("/enviar");
  const envio = page.getByTestId("envio-etapas");
  await expect(envio).toBeVisible({ timeout: 20_000 });
  return envio;
}

const continuar = (page: Page) => page.getByTestId("continuar-envio");

test("faixa avulsa: áudio com onda e título sugerido, capa recortada, chips, direitos e publicar", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const { pedidos, conta } = await simularEnvio(page);
  const envio = await abrir(page, baseURL);
  // A navegação inferior sai de cena no fluxo de envio (ajuste do Julio na aprovação da #386).
  await expect(page.getByTestId("nav-inferior")).toBeHidden();
  await expect(envio.getByRole("heading", { level: 1, name: "Escolha o áudio" })).toBeVisible();
  await foto(page, "envio-1-vazio", testInfo);

  // Sem arquivo, Continuar explica o que falta.
  await continuar(page).click();
  await expect(envio.getByText("Escolha o arquivo de áudio.")).toBeVisible();

  await envio.getByTestId("entrada-audio").setInputFiles(audio("noite-em-santa-teresa_master-final.wav", 3));
  await expect(envio.getByRole("textbox", { name: "Título" })).toHaveValue("Noite em santa teresa");
  await expect(envio.getByTestId("duracao-arquivo")).toHaveText("0:03");
  await expect(envio.getByTestId("rascunho-salvo")).toHaveText("Rascunho salvo");
  await foto(page, "envio-1-audio", testInfo);

  // Rascunho: recarregar mantém o título digitado (o arquivo o navegador não guarda).
  await envio.getByRole("textbox", { name: "Título" }).fill("Santa Teresa");
  await page.reload();
  await expect(envio).toBeVisible({ timeout: 20_000 });
  await envio.getByTestId("entrada-audio").setInputFiles(audio("noite-em-santa-teresa_master-final.wav", 3));
  await expect(envio.getByRole("textbox", { name: "Título" })).toHaveValue("Santa Teresa");

  await continuar(page).click();
  await expect(envio.getByRole("heading", { level: 1, name: "Capa" })).toBeVisible();
  await expect(envio.getByRole("img", { name: "Cartão de compartilhamento: Santa Teresa, Artista de teste" })).toBeVisible();
  await envio.getByTestId("entrada-capa").setInputFiles("public/brand/cartao-marca.png");
  await expect(envio.getByTestId("quadro-capa")).toBeVisible();
  await envio.getByTestId("usar-capa").click();
  await expect(envio.getByTestId("capa-escolhida")).toBeVisible();
  await foto(page, "envio-2-capa", testInfo);

  await continuar(page).click();
  await expect(envio.getByRole("heading", { level: 1, name: "Detalhes" })).toBeVisible();
  await envio.locator("label", { hasText: /^MPB$/ }).click();
  await expect(envio.getByRole("radio", { name: "MPB" })).toBeChecked();
  await envio.locator("label", { hasText: /^Chuva$/ }).click();
  await expect(envio.getByRole("radio", { name: "Chuva" })).toBeChecked();
  await envio.getByText("Ficha técnica").click();
  await envio.getByRole("textbox", { name: "Compositor" }).fill("Lia Monteverde");
  await foto(page, "envio-3-detalhes", testInfo);

  await continuar(page).click();
  await expect(envio.getByRole("heading", { level: 1, name: "Direitos" })).toBeVisible();
  await expect(continuar(page)).toBeDisabled();
  await envio.getByRole("checkbox", { name: /Tenho os direitos/ }).check();
  await foto(page, "envio-4-direitos", testInfo);
  await continuar(page).click();

  await expect(page.getByTestId("envio-concluido")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Faixa publicada" })).toBeVisible();
  await expect(page.getByTestId("ver-trilha")).toBeVisible();
  expect(pedidos[0]).toMatchObject({
    title: "Santa Teresa",
    contentType: "audio/wav",
    rightsConfirmed: true,
    durationSec: 3,
    genre: "mpb",
    mood: "chuva",
    cover: { contentType: "image/jpeg" },
    credits: { composer: "Lia Monteverde" },
  });
  expect(conta).toEqual({ put: 2, publicar: 1 });
  // Publicado: o rascunho some.
  expect(await page.evaluate(() => localStorage.getItem("radioon:rascunho-envio:v1"))).toBeNull();
  await foto(page, "envio-5-publicada", testInfo);
});

test("álbum ou EP: nome, faixas reordenáveis e removíveis, publicar todas", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const { pedidos, conta } = await simularEnvio(page);
  const envio = await abrir(page, baseURL);
  await envio.getByRole("radio", { name: "Álbum ou EP" }).click();
  await expect(envio.getByRole("heading", { level: 1, name: "Faixas do lançamento" })).toBeVisible();
  await envio.getByRole("textbox", { name: "Nome do lançamento" }).fill("Bonde das onze");
  await envio.getByTestId("entrada-audio").setInputFiles([audio("01-santa-teresa.wav", 2, 220), audio("02-bonde-das-onze.wav", 3, 330), audio("03-ladeira_v2.wav", 2, 440)]);
  const titulos = envio.getByTestId("titulo-faixa-album");
  await expect(titulos).toHaveCount(3);
  await expect.poll(async () => Promise.all((await titulos.all()).map((t) => t.inputValue()))).toEqual(["Santa teresa", "Bonde das onze", "Ladeira"]);

  // Reordenar pela alça (teclado) e tirar uma faixa.
  const alca = envio.getByRole("button", { name: /^Mover Ladeira/ });
  await alca.focus();
  await alca.press("ArrowUp");
  await expect.poll(async () => Promise.all((await titulos.all()).map((t) => t.inputValue()))).toEqual(["Santa teresa", "Ladeira", "Bonde das onze"]);
  await envio.getByRole("button", { name: "Tirar Santa teresa" }).click();
  await expect(titulos).toHaveCount(2);
  await titulos.first().fill("Ladeira (ao vivo)");
  await foto(page, "envio-ep-1-faixas", testInfo);

  await continuar(page).click();
  await expect(envio.getByRole("heading", { level: 1, name: "Capa" })).toBeVisible();
  await continuar(page).click();
  await envio.locator("label", { hasText: /^Samba$/ }).click();
  await expect(envio.getByRole("radio", { name: "Samba" })).toBeChecked();
  await expect(envio.getByText("Ficha técnica")).toHaveCount(0);
  await continuar(page).click();
  await envio.getByRole("checkbox", { name: /Tenho os direitos destas faixas/ }).check();
  await foto(page, "envio-ep-4-direitos", testInfo);
  await continuar(page).click();

  await expect(page.getByRole("heading", { name: "EP publicado" })).toBeVisible({ timeout: 20_000 });
  expect(pedidos[0]).toMatchObject({
    title: "Bonde das onze",
    kind: "ep",
    rightsConfirmed: true,
    genre: "samba",
    cover: null,
    faixas: [
      { title: "Ladeira (ao vivo)", contentType: "audio/wav", durationSec: 2 },
      { title: "Bonde das onze", contentType: "audio/wav", durationSec: 3 },
    ],
  });
  expect(conta).toEqual({ put: 2, publicar: 2 });
});

// Prints nos 3 temas, a 360 px e no desktop: envio (etapa 1) e editor de playlist com o topo inline e o rodapé leve.
for (const tema of ["original", "grafite", "azul"] as const) {
  for (const l of [{ nome: "360", viewport: { width: 360, height: 780 } }, { nome: "desktop", viewport: { width: 1280, height: 860 } }] as const) {
    test(`prints da #386 (${tema}, ${l.nome})`, async ({ page, baseURL }, testInfo) => {
      test.skip(testInfo.project.name !== "android", "um projeto basta: a largura é fixada aqui");
      await page.setViewportSize(l.viewport);
      await preparar(page, tema);
      await page.context().addCookies([
        { name: "radioon_demo_envio", value: "1", url: baseURL! },
        { name: "radioon_demo_editor", value: "1", url: baseURL! },
      ]);
      await page.goto("/enviar");
      await expect(page.getByTestId("envio-etapas")).toBeVisible({ timeout: 20_000 });
      await foto(page, `envio-${tema}-${l.nome}`, testInfo);
      await page.goto("/playlist/00000000-0000-4000-8000-000000000701");
      await expect(page.getByTestId("marcar-tema").filter({ visible: true })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByTestId("nav-inferior")).toBeVisible();
      await foto(page, `playlist-${tema}-${l.nome}`, testInfo);
    });
  }
}

test("player cheio: vinil central com a capa como selo, girando só tocando (#404)", async ({ page }, testInfo) => {
  await preparar(page);
  await page.goto("/");
  await page.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await mini.getByRole("button", { name: /Abrir player/ }).click();
  const cheio = page.getByRole("dialog", { name: /^Tocando:/ });
  const vinil = cheio.getByTestId("vinil");
  await expect(vinil).toHaveAttribute("data-tocando", "true");
  // Disco redondo e central (não mais capa quadrada na frente), 1 volta a cada 10 s.
  const giro = vinil.locator(".vinil-giro");
  await expect(giro).toHaveCSS("animation-duration", "10s");
  await expect(giro).toHaveCSS("animation-play-state", "running");
  await foto(page, "player-tocando", testInfo);
  await cheio.getByRole("button", { name: "Pausar" }).click();
  await expect(vinil).toHaveAttribute("data-tocando", "false");
  await expect(giro).toHaveCSS("animation-play-state", "paused");
  await foto(page, "player-pausado", testInfo);
});
