import { expect, test, type Page } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Telas do redesenho mobile-first. Rodam em viewport de celular.
test.use({ viewport: { width: 390, height: 844 } });

/** A Rádio chega em streaming: o Player On só aparece quando o conteúdo carregou. */
async function radioCarregada(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "No ar", exact: true })).toBeVisible({ timeout: 20_000 });
}

test("navegação inferior tem 3 abas e leva a cada tela", async ({ page }) => {
  await radioCarregada(page);
  const nav = page.getByRole("navigation", { name: "Principal" });
  await expect(nav.getByRole("link")).toHaveText(["Rádio", "Explorar", "Biblioteca"]);
  await expect(nav.getByRole("link", { name: "Rádio", exact: true })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "Explorar" }).click();
  await expect(page).toHaveURL(/\/explorar/);
  await expect(page.getByRole("heading", { name: "Explorar" })).toBeVisible();
  await nav.getByRole("link", { name: "Rádio", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("Home segue a ordem: No ar, Agora combina, Seleção radioOn, Artistas para conhecer (sem círculos de stories)", async ({ page }) => {
  await radioCarregada(page);
  // Cabeçalho: logo à esquerda e menu à direita, na mesma linha; sem selo "No ar".
  await expect(page.getByTestId("selo-no-ar")).toHaveCount(0);
  const [l, m] = await Promise.all([page.getByRole("link", { name: "radioOn, início" }).boundingBox(), page.getByRole("button", { name: "Abrir menu" }).boundingBox()]);
  expect(Math.abs((l!.y + l!.height / 2) - (m!.y + m!.height / 2))).toBeLessThan(20);
  expect(l!.x).toBeLessThan(m!.x);
  // Sem círculos de stories na Home; visitante novo vê as boas-vindas como 1º card de Artistas para conhecer.
  await expect(page.getByRole("region", { name: "Stories", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("stories-circulos")).toHaveCount(0);
  await expect(page.getByTestId("linha-artistas").filter({ visible: true }).getByRole("button").first()).toHaveAccessibleName("Ver stories de radioOn");
  const nomes = ["No ar", /Agora combina com/, "Seleção radioOn", "Artistas para conhecer", "Faixas"] as const;
  let ultimo = -1;
  for (const n of nomes) {
    const caixa = await page.getByRole("region", { name: n, exact: typeof n === "string" }).first().boundingBox();
    expect(caixa, String(n)).not.toBeNull();
    expect(caixa!.y).toBeGreaterThan(ultimo);
    ultimo = caixa!.y;
  }
  await expect(page.getByRole("region", { name: "A seguir" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "A seguir" }).getByRole("button")).toHaveCount(3);
  // Sem busca na Home (é do Explorar) e sem chips de filtro (#432).
  await expect(page.getByRole("search")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Filtros" })).toHaveCount(0);
});

test("Player On (#455): controles ⏮ ▶ ⏭ em linha própria e A seguir visível tocando", async ({ page }) => {
  await radioCarregada(page);
  const cartao = page.getByTestId("cartao-no-ar");
  await expect(cartao.getByRole("button", { name: "Faixa anterior" })).toBeVisible();
  await expect(cartao.getByRole("button", { name: "Próxima faixa" })).toBeVisible();
  await expect(cartao.getByTestId("play")).toBeVisible();
  await cartao.getByTestId("play").click();
  await expect(cartao.getByRole("group", { name: "A seguir" })).toBeVisible();
  await expect(cartao.getByRole("group", { name: "A seguir" }).getByRole("button").first()).toBeVisible();
});

test("story de boas-vindas abre e a Seleção radioOn tem página", async ({ page }) => {
  await radioCarregada(page);
  await page.getByRole("button", { name: "Ver stories de radioOn" }).click();
  // O boas-vindas fixo é o mais novo do grupo (vem por último; a demonstração tem outro antes).
  const visor = page.getByRole("dialog", { name: /Stories de radioOn/ });
  await expect(visor).toBeVisible();
  for (let k = 0; k < 3 && !(await visor.getByText("Ouvir: é só dar play").isVisible()); k++) await page.keyboard.press("ArrowRight");
  await expect(visor.getByText("Ouvir: é só dar play")).toBeVisible();
  // Perfil oficial: o menu ⋯ não oferece denunciar.
  await visor.getByRole("button", { name: "Mais opções" }).click();
  await expect(visor.getByText("Carregando…")).toBeHidden({ timeout: 15_000 });
  await expect(visor.getByRole("button", { name: "Denunciar" })).toHaveCount(0);
  await visor.getByRole("button", { name: "Fechar painel" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("region", { name: "Seleção radioOn" }).getByRole("link").first().click();
  await expect(page).toHaveURL(/\/playlist\/radioon-/);
  await expect(page.getByRole("link", { name: "radioOn", exact: true })).toBeVisible();
});

const DEMO = /Madrugada no Convés|Faróis|Ondas curtas|Vitrola azul|Porto sem pressa|Sinal âmbar|Maré de domingo|Fio de prata/;

// Fora de produção a Rádio tem o catálogo de demonstração (lib/radio/demo.ts, áudio local): estes
// testes nunca são pulados e exercitam lista, play, mini player e player cheio.
test("Rádio cheia: cartão No ar, grade, abas e Seleção radioOn", async ({ page }) => {
  await radioCarregada(page);
  const noAr = page.getByRole("region", { name: "No ar" });
  await expect(noAr).toBeVisible();
  await expect(noAr.getByText(/pontos/)).toHaveCount(0); // #404: sem pontos na interface
  // Sem histórico, "Continue ouvindo" fica oculto; Playlisters saiu da Rádio.
  await expect(page.getByRole("region", { name: "Continue ouvindo" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Playlisters em alta" })).toHaveCount(0);
  const abas = page.getByRole("tablist", { name: "Listas" });
  await expect(abas.getByRole("tab")).toHaveText(["Descobertas", "Em alta", "Novidades"]);
  // Vitrine (#338): carrossel de playlists logo abaixo das abas, com capa (mosaico), nome e curador.
  const destaque = page.getByTestId("playlists-destaque");
  await expect(destaque.getByTestId("cartao-playlist").first()).toBeVisible();
  await expect(destaque.getByTestId("capa-mosaico").first()).toBeVisible();
  // Abas nunca vazias: sem curadoria, Descobertas mostra as menos ouvidas.
  await expect(page.getByRole("list", { name: "Descobertas" }).getByRole("button").first()).toBeVisible();
  await abas.getByRole("tab", { name: "Em alta" }).click();
  await expect(page.getByRole("list", { name: "Em alta" }).getByRole("button").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Seleção radioOn" })).toBeVisible();
});

test("Ouvir agora toca, mini player persiste e abre o player cheio", async ({ page }) => {
  await radioCarregada(page);
  const noAr = page.getByRole("region", { name: "No ar" });
  await expect(page.getByTestId("mini-player")).toHaveCount(0);
  await noAr.getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini).toBeVisible();
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  // Persiste ao trocar de página e abre o player cheio ao toque.
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Explorar" }).click();
  await expect(mini).toBeVisible();
  await mini.getByRole("button", { name: /Abrir player/ }).click();
  const cheio = page.getByRole("dialog");
  await expect(cheio).toBeVisible();
  for (const n of ["Curtir", "Salvar", "Apoiar", "Compartilhar"]) await expect(cheio.getByRole("button", { name: n })).toBeVisible();
  await expect(cheio.getByTestId("capa-player")).toBeVisible();
});

test("toda faixa publicada aparece no Explorar e toca de lá", async ({ page }) => {
  await page.goto("/explorar");
  const lista = page.getByRole("list", { name: "Todas as faixas" });
  await expect(lista.getByRole("button").first()).toBeVisible({ timeout: 20_000 });
  expect(await lista.getByRole("button").count()).toBeGreaterThanOrEqual(8);
  // A prévia pode ter faixas reais (sem B2 não tocam): o play é conferido numa faixa de demonstração.
  await lista.getByRole("button", { name: DEMO }).first().click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
});

test("toca do cartão No ar e de uma aba de lista", async ({ page }) => {
  await radioCarregada(page);
  await page.getByRole("region", { name: "No ar" }).getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  // Só uma faixa parada ("Tocar …"): a que já toca vira "Pausar …" e clicar nela pausaria (causa da instabilidade no gate #68).
  const outra = page.getByRole("list", { name: "Descobertas" }).getByRole("button", { name: new RegExp(`^Tocar (${DEMO.source})`) }).first();
  await outra.click();
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
});

test("Player On acompanha a faixa tocando e mostra a fila real", async ({ page }) => {
  await radioCarregada(page);
  const noAr = page.getByRole("region", { name: "No ar", exact: true });
  const outra = page.getByRole("list", { name: "Descobertas" }).getByRole("button", { name: new RegExp(`^Tocar (${DEMO.source})`) }).first();
  const rotulo = (await outra.getAttribute("aria-label")) ?? "";
  await outra.click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  // O cartão passa a mostrar a faixa que está tocando (título igual ao do mini player).
  const titulo = (await mini.locator("span.font-semibold").first().textContent()) ?? "";
  await expect(noAr.getByTestId("titulo-no-ar")).toHaveText(titulo);
  expect(rotulo).toContain(titulo);
  // "Ver fila" abre o painel com a fila completa.
  const verFila = noAr.getByRole("button", { name: "Ver fila" });
  if (await verFila.count()) {
    await verFila.click();
    await expect(page.getByRole("dialog", { name: "Fila" }).getByTestId("fila-completa")).toBeVisible();
  }
});

test("PWA: manifesto com share target de áudio e service worker", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  expect(m.share_target.action).toBe("/compartilhar");
  expect(m.share_target.params.files[0].accept).toContain(".m4a");
  const sw = await request.get("/sw.js");
  expect(sw.ok()).toBe(true);
  expect(await sw.text()).toContain("/compartilhar");
});

test("Perfil de visitante mostra o convite; Métricas/Pontos levam a ele", async ({ page }) => {
  await page.goto("/minha-radio");
  await expect(page.getByRole("heading", { name: "Perfil" })).toBeVisible({ timeout: 20_000 });
  const convite = page.getByRole("region", { name: "Entre na radioOn" });
  await expect(convite.getByText("Seu som guardado")).toBeVisible();
  await expect(convite.getByText("Seguir artistas")).toBeVisible();
  await expect(convite.getByText("Salvar playlists")).toBeVisible();
  await expect(convite.getByText("Compartilhar", { exact: true })).toBeVisible();
  await expect(convite.getByText("Enviar música")).toHaveCount(0);
  await expect(convite.getByRole("button", { name: "Entrar com Google" })).toBeVisible();
  await page.goto("/pontos");
  await expect(page).toHaveURL(/\/minha-radio/);
  await page.goto("/metricas");
  await expect(page).toHaveURL(/\/minha-radio/);
});

test("login mostra a frase da marca", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("Música para os melhores ouvintes.")).toBeVisible();
  await expect(page.getByRole("img", { name: "radioOn" }).first()).toBeVisible();
});

test("tela de escolher perfil aposentada (#398): /onboarding cai na Rádio", async ({ page }) => {
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Como você vai usar a radioOn?")).toHaveCount(0);
});

test("primeiro acesso (gostos) pede conta antes", async ({ page }) => {
  await page.goto("/onboarding/gostos");
  await expect(page).toHaveURL(/\/(login|entrar)/);
});

test("página de faixa inexistente dá 404 e as rotas novas de API respondem sem quebrar", async ({ page, request }) => {
  await page.goto("/faixa/not-a-uuid");
  await expect(page.getByText("Página não encontrada")).toBeVisible();
  const capa = await request.get("/api/tracks/not-a-uuid/capa");
  expect(capa.status()).toBe(404);
  const reacao = await request.post("/api/tracks/123e4567-e89b-42d3-a456-426614174000/reacao", { data: { kind: "like", on: true } });
  expect([401, 503]).toContain(reacao.status());
  const lista = await request.get("/api/reacoes");
  expect(lista.status()).toBe(401);
  // Exportar meus dados: sem conta, nada sai (nem cacheado).
  const exportar = await request.get("/api/conta/exportar");
  expect(exportar.status()).toBe(401);
  expect(exportar.headers()["cache-control"]).toContain("no-store");
  // Capa própria da playlist: sem capa/uuid inválido = 404; upload sem conta nunca assina URL.
  expect((await request.get("/api/playlists/not-a-uuid/capa")).status()).toBe(404);
  const up = await request.post("/api/playlists/123e4567-e89b-42d3-a456-426614174000/capa", { data: { contentType: "image/jpeg", size: 1000 } });
  expect([401, 503]).toContain(up.status());
});

test("ícone, manifesto e logo da marca são servidos", async ({ request }) => {
  expect((await request.get("/brand/logo.png")).status()).toBe(200);
  expect((await request.get("/icon.png")).status()).toBe(200);
  const m = await request.get("/manifest.webmanifest");
  expect(m.status()).toBe(200);
  expect((await m.json()).background_color).toBe("#0b0b0d");
});

test("busca no Explorar filtra por título e avisa quando não acha", async ({ page }) => {
  await page.goto("/explorar?q=zzzxyz");
  await expect(page.getByRole("search")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Nada encontrado|Ainda não|vazio/i).first()).toBeVisible({ timeout: 20_000 });
});

test("perfil público: id inválido ou desconhecido dá 404", async ({ page }) => {
  await page.goto("/perfil/not-a-uuid");
  await expect(page.getByText("Página não encontrada")).toBeVisible({ timeout: 20_000 });
  await page.goto("/perfil/00000000-0000-4000-8000-00000000ffff");
  await expect(page.getByText("Página não encontrada")).toBeVisible({ timeout: 20_000 });
});

test("Playlisters (no Explorar) levam ao perfil público", async ({ page }) => {
  await page.goto("/explorar");
  const link = page.getByRole("region", { name: "Quem faz a radioOn" }).getByRole("link", { name: /Playlister$/ }).first();
  await link.click();
  await expect(page).toHaveURL(/\/perfil\/[0-9a-f-]{36}/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Playlists" })).toBeVisible();
});

// Faixa de demonstração (fora de produção): pré-visualização para WhatsApp e redes.
const FAIXA_DEMO = "00000000-0000-4000-8000-000000000001";

test("compartilhar: ?de=radio abre a Rádio com o play em destaque; o og:url (robôs) aponta para a faixa", async ({ page, request }) => {
  // #404: pessoas vão direto para a Rádio, com a faixa no topo do Player On.
  await page.goto(`/faixa/${FAIXA_DEMO}?de=radio`);
  await expect(page).toHaveURL(`/?tocar=${FAIXA_DEMO}`);
  await expect(page.getByRole("region", { name: "No ar" }).getByTestId("play")).toHaveAttribute("data-destaque", "true", { timeout: 20_000 });
  // Robôs de prévia recebem a página da faixa com a meta.
  const html = await (await request.get(`/faixa/${FAIXA_DEMO}?de=radio`, { headers: { "user-agent": "facebookexternalhit/1.1" }, maxRedirects: 0 })).text();
  expect(html).toMatch(new RegExp(`<meta property="og:url" content="[^"]*/faixa/${FAIXA_DEMO}"`));
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  await expect(page.getByTestId("play")).toBeVisible();
  await expect(page.getByTestId("play-destaque")).toHaveCount(0);
});

test("compartilhar: Baixar cartão desenha o cartão player da faixa no navegador (JPEG 1200x630, ≤ 300 KB)", async ({ page }) => {
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  await page.getByRole("button", { name: "Compartilhar" }).first().click();
  const painel = page.getByRole("region", { name: "Compartilhar" });
  const baixou = page.waitForEvent("download", { timeout: 20_000 });
  await painel.getByRole("button", { name: "Baixar cartão" }).click();
  const download = await baixou;
  expect(download.suggestedFilename()).toBe(`radioon-${FAIXA_DEMO}.jpg`);
  const caminho = await download.path();
  const { readFile } = await import("node:fs/promises");
  const jpeg = await readFile(caminho);
  expect(jpeg.subarray(0, 3).toString("hex")).toBe("ffd8ff");
  expect(jpeg.length).toBeGreaterThan(5_000);
  expect(jpeg.length).toBeLessThanOrEqual(300 * 1024);
});

test("compartilhar: página da faixa tem Open Graph e a imagem é a estática da marca", async ({ page, request }) => {
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  const og = page.locator('meta[property="og:image"]');
  await expect(og).toHaveAttribute("content", /\/og\.jpg$/);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /Madrugada no Convés · Lia Norte/);
  const img = await request.get(`/api/tracks/${FAIXA_DEMO}/og`);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toContain("image/jpeg");
  expect((await img.body()).length).toBeGreaterThan(5_000);
});

test("capas geradas são distintas entre faixas", async ({ page }) => {
  await page.goto("/explorar");
  const lista = page.getByRole("list", { name: "Todas as faixas" });
  await expect(lista.getByRole("button").first()).toBeVisible({ timeout: 20_000 });
  const sig = await lista.locator('[data-testid="capa-gerada"]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("data-glifo")}|${e.getAttribute("data-textura")}|${e.innerHTML.match(/stop-color="([^"]+)"/)?.[1]}`),
  );
  expect(new Set(sig).size).toBeGreaterThanOrEqual(5);
});

test("Explorar: recomendações, carrosséis, artistas, gêneros e climas navegáveis", async ({ page }) => {
  await page.goto("/explorar");
  for (const n of ["Para você", "Descobertas", "Em alta", "Novidades", "Quem faz a radioOn", "Playlists", "Gêneros", "Climas"]) {
    await expect(page.getByRole("region", { name: n, exact: true })).toBeVisible({ timeout: 20_000 });
  }
  // Quem faz a radioOn (#338): artistas e playlisters lado a lado, com a etiqueta do papel.
  const quem = page.getByRole("region", { name: "Quem faz a radioOn" });
  await expect(quem.getByText("Artista", { exact: true }).first()).toBeVisible();
  await expect(quem.getByText("Playlister", { exact: true }).first()).toBeVisible();
  await expect(page.getByTestId("carrossel-playlists").getByTestId("cartao-playlist").first()).toBeVisible();
  // Recomendação toca com um toque.
  await page.getByRole("region", { name: "Para você", exact: true }).getByRole("listitem").first().getByRole("button").click();
  await expect(page.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  // Gênero vira uma lista de faixas.
  await page.getByRole("region", { name: "Gêneros", exact: true }).getByRole("link").first().click();
  await expect(page).toHaveURL(/\/explorar\?genero=/);
  await expect(page.getByRole("heading", { name: /^Gênero:/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("list", { name: /^Faixas de/ }).getByRole("button").first()).toBeVisible();
  await page.goto("/explorar");
  await page.getByRole("region", { name: "Climas", exact: true }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: /^Clima:/ })).toBeVisible({ timeout: 20_000 });
});

test("Álbuns: no Explorar (#432), página do álbum e tocar álbum", async ({ page }) => {
  await page.goto("/?f=albuns"); // link antigo do chip vai para o Explorar
  await expect(page).toHaveURL(/\/explorar#albuns$/, { timeout: 20_000 });
  const link = page.getByRole("region", { name: "Álbuns e EPs" }).filter({ visible: true }).first().getByRole("link", { name: /Sinais/ });
  await link.click();
  await expect(page).toHaveURL(/\/album\//);
  await expect(page.getByRole("heading", { name: "Sinais" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("list", { name: /Faixas de Sinais/ }).getByRole("button")).toHaveCount(3);
  await page.getByTestId("play-album").click();
  await expect(page.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await page.goto("/album/not-a-uuid");
  await expect(page.getByText("Página não encontrada")).toBeVisible({ timeout: 20_000 });
});

test("rotas de álbum e envio exigem login", async ({ request }) => {
  const r = await request.post("/api/albums/upload", { data: {} });
  expect([401, 503]).toContain(r.status());
});

const STORY_DEMO = "00000000-0000-4000-8000-000000000501";
const STORY_ARQUIVADO = "00000000-0000-4000-8000-000000000503";

test("Stories: linha no Explorar, visor em tela cheia com música, compartilhar e denunciar", async ({ page }) => {
  await page.goto("/explorar");
  const faixa = page.getByRole("region", { name: "Stories", exact: true });
  await expect(faixa).toBeVisible({ timeout: 20_000 });
  await expect(faixa).toBeVisible();
  await faixa.getByRole("button", { name: /Ver stories de Lia Norte/ }).click();
  const visor = page.getByRole("dialog", { name: /Stories de Lia Norte/ });
  await expect(visor).toBeVisible();
  await expect(visor.getByText("Ensaio aberto hoje à noite")).toBeVisible();
  await expect(visor.getByTestId("story-faixa")).toContainText("Madrugada no Convés");
  await expect(visor.getByRole("link", { name: "Ouvir a faixa" })).toHaveAttribute("href", /\/faixa\//);
  await expect(visor.getByText(/No ar por mais/)).toHaveCount(0);
  // Compartilhar: linha de ícones, sem a grade antiga nem o texto explicativo.
  await visor.getByRole("button", { name: "Compartilhar" }).click();
  const painel = visor.getByRole("region", { name: "Compartilhar" });
  for (const n of ["WhatsApp", "Instagram", "Facebook", "LinkedIn", "Copiar link", "Mais"]) await expect(painel.getByLabel(n, { exact: true })).toBeVisible();
  await expect(painel.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /wa\.me/);
  await expect(painel.getByRole("button", { name: "Baixar cartão" })).toBeVisible();
  await expect(visor.getByText(/Instagram não tem link/)).toHaveCount(0);
  await painel.getByRole("button", { name: "Fechar painel" }).click();
  // Denunciar (menu ⋯) exige conta: visitante é convidado a entrar.
  await visor.getByRole("button", { name: "Mais opções" }).click();
  await visor.getByRole("button", { name: "Denunciar" }).click({ timeout: 15_000 });
  await expect(visor.getByText(/Entre com uma conta para denunciar/)).toBeVisible({ timeout: 15_000 });
  // Sem conta, o painel de login contextual abre por cima e volta ao story depois de entrar.
  const login = page.getByRole("dialog", { name: "Entre na radioOn" });
  await expect(login).toBeVisible();
  await expect(login.locator('input[name="next"]')).toHaveValue(/^\/story\//);
  await login.getByRole("button", { name: "Fechar" }).click();
  await expect(login).toBeHidden();
  await visor.getByRole("button", { name: "Fechar painel" }).click();
  await visor.getByRole("button", { name: "Fechar stories" }).click();
  await expect(visor).toBeHidden();
});

test("Story: página abre o visualizador, com Open Graph, cartão 9:16 e arquivo no perfil", async ({ page, request }) => {
  await page.goto(`/story/${STORY_DEMO}`);
  await expect(page.getByRole("dialog", { name: /Stories de Lia Norte/ }).getByText("Ensaio aberto hoje à noite")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.jpg$/);
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
  const img = await request.get(`/api/stories/${STORY_DEMO}/cartao`);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toContain("image/jpeg");
  // #271: story com mais de 24 h vai para o Arquivo do dono; ninguém mais o vê (nem pelo link nem no perfil).
  await page.goto(`/story/${STORY_ARQUIVADO}`);
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/perfil/00000000-0000-4000-8000-000000000201");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("stories-autor")).toHaveCount(0);
});

test("Stories: publicar e denunciar exigem conta; novo story redireciona ao login", async ({ page, request }) => {
  expect([401, 503]).toContain((await request.post("/api/stories", { data: { body: "oi" } })).status());
  expect([401, 503]).toContain((await request.post(`/api/stories/${STORY_DEMO}/denunciar`, { data: {} })).status());
  // Fase 2: comentar, apagar e denunciar comentário exigem conta; visualizar nunca falha o visualizador.
  expect([401, 503]).toContain((await request.post(`/api/stories/${STORY_DEMO}/comentarios`, { data: { kind: "texto", body: "Hino!" } })).status());
  expect([401, 503]).toContain((await request.delete(`/api/stories/${STORY_DEMO}`)).status());
  expect([401, 503]).toContain((await request.delete(`/api/stories/comentarios/${STORY_DEMO}`)).status());
  expect([401, 503]).toContain((await request.post(`/api/stories/comentarios/${STORY_DEMO}/denunciar`)).status());
  expect([200, 202]).toContain((await request.post(`/api/stories/${STORY_DEMO}/visualizar`)).status());
  expect([401, 403, 503]).toContain((await request.get(`/api/stories/${STORY_DEMO}/estatisticas`)).status()); // 403: o visualizar acima criou sessão anônima
  await page.goto("/stories/novo");
  await expect(page).toHaveURL(/\/login\?next=%2Fstories%2Fnovo/);
});

test("Apagar só para o dono: visitante não vê o ⋯ de faixa nem de álbum; ações recusam sem conta", async ({ page }) => {
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /^Mais ações/ })).toHaveCount(0);
  await page.goto("/album/00000000-0000-4000-8000-000000000401");
  await expect(page.getByRole("heading", { name: "Sinais" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /^Mais ações/ })).toHaveCount(0);
  // Aviso com Desfazer vindo de outra página exige conta: visitante vai ao login.
  await page.goto(`/meus-envios?apagado=faixa.${FAIXA_DEMO}`);
  await expect(page).toHaveURL(/\/login\?next=%2Fmeus-envios/);
});

test("Continue ouvindo: grade de atalhos, progresso e retomada do ponto exato", async ({ page }) => {
  await radioCarregada(page);
  await page.getByRole("list", { name: "Descobertas" }).getByRole("button", { name: DEMO }).first().click();
  await expect(page.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2500);
  await page.getByTestId("mini-player").getByRole("button", { name: "Pausar" }).click();
  // Visitar um álbum e um perfil também entra no histórico (mistura de tipos).
  await page.goto("/album/00000000-0000-4000-8000-000000000401");
  await expect(page.getByRole("heading", { name: "Sinais" })).toBeVisible({ timeout: 20_000 });
  await page.goto("/");
  const secao = page.getByRole("region", { name: "Continue ouvindo" });
  await expect(secao).toBeVisible({ timeout: 20_000 });
  const n = await secao.getByRole("listitem").count();
  expect(n).toBeGreaterThanOrEqual(2);
  expect(n).toBeLessThanOrEqual(6);
  await expect(secao.getByTestId("progresso").first()).toBeVisible();
  // Toque na faixa retoma de onde parou (≥ 2 s), não do zero.
  await secao.getByRole("button", { name: /^Retomar/ }).first().click();
  await expect(page.getByTestId("mini-player").getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")!.currentTime), { timeout: 10_000 }).toBeGreaterThan(1.5);
});

test("Rádio sem chips (#432): Player On → abas → Playlists em destaque; Todas as faixas ordenável no Explorar", async ({ page }) => {
  await radioCarregada(page);
  await expect(page.getByRole("navigation", { name: "Filtros" })).toHaveCount(0);
  for (const nome of ["Tudo", "Faixas", "Playlists"]) await expect(page.getByRole("main").getByRole("button", { name: nome, exact: true })).toHaveCount(0);
  await expect(page.getByRole("tablist", { name: "Listas" }).getByRole("tab")).toHaveText(["Descobertas", "Em alta", "Novidades"]);
  await expect(page.getByTestId("playlists-destaque").first()).toBeVisible();
  // Link antigo do chip "Faixas" vai para a seção do Explorar.
  await page.goto("/?f=faixas");
  await expect(page).toHaveURL(/\/explorar#todas-as-faixas$/, { timeout: 20_000 });
  const secao = page.getByTestId("todas-as-faixas").filter({ visible: true }).first(); // streaming pode duplicar por instantes
  await expect(secao).toBeVisible({ timeout: 20_000 });
  const ordem = secao.getByRole("group", { name: "Ordenar" });
  await expect(ordem.getByRole("radio")).toHaveCount(2);
  await expect(ordem.getByRole("radio", { name: "Mais recentes" })).toBeChecked();
  await ordem.getByText("A–Z").click();
  const titulos = (await secao.getByRole("list", { name: "Todas as faixas" }).getByRole("listitem").allTextContents()).map((t) => t.trim());
  expect(titulos.length).toBeGreaterThanOrEqual(8);
  const nomes = await secao.getByRole("list", { name: "Todas as faixas" }).getByRole("listitem").evaluateAll((li) => li.map((l) => l.querySelector("button")?.getAttribute("aria-label") ?? ""));
  const soTitulo = nomes.map((n) => n.replace(/^(Tocar|Pausar) /, "").replace(/, [^,]+$/, ""));
  expect(soTitulo).toEqual([...soTitulo].sort((a, b) => a.localeCompare(b, "pt-BR", { sensitivity: "base" })));
});

// Hub de playlists (#122, fase 2; #271): com a demonstração, cada seção tem o mínimo de 3 itens. As playlists da
// demonstração são recentes: todas vão para Recém-publicadas e o rodízio ("Da comunidade") fica sem o mínimo.
test("hub de playlists: Seleção, Playlisters oficiais, Recém-publicadas, Tema da semana, Playlists em alta, Playlisters em destaque e Mais playlistados", async ({ page }) => {
  // Os chips da Rádio saíram (#432): o link antigo do chip "Playlists" vai para o Explorar, que tem o hub sem a Seleção (ela está na Rádio).
  await page.goto("/?f=playlists");
  await expect(page).toHaveURL(/\/explorar$/, { timeout: 20_000 });
  const hub = page.getByTestId("hub-playlists").first();
  await expect(hub).toBeVisible({ timeout: 20_000 });
  const secoes = ["Playlists em alta", "Playlisters em destaque", "Mais playlistados"];
  for (const nome of secoes) await expect(hub.getByRole("region", { name: nome })).toBeVisible();
  await expect(hub.getByRole("region", { name: /^Tema da semana: / })).toBeVisible();
  const titulos = await hub.getByRole("heading", { level: 2 }).allTextContents();
  expect(titulos.map((t) => t.replace(/^Tema da semana: .*/, "Tema da semana"))).toEqual(["Recém-publicadas", "Tema da semana", ...secoes]);
  await expect(hub.getByTestId("hub-recentes").getByTestId("cartao-playlist").first()).toBeVisible();
  await expect(hub.getByText(/Monte a sua|Monte sua playlist/)).toHaveCount(0);
  const alta = hub.getByRole("region", { name: "Playlists em alta" });
  await expect(alta.getByText(/\d+ salvamentos?/).first()).toBeVisible();
  const ranking = hub.getByRole("list", { name: "Ranking de artistas" });
  await expect(ranking.getByText("1º").first()).toBeVisible();
  await expect(ranking.getByText(/entrou em \d+ playlists?/).first()).toBeVisible();
  await alta.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/playlist\/[0-9a-f-]{36}/, { timeout: 20_000 });
  // Explorar não repete a Seleção.
  await page.goto("/explorar");
  const hubExplorar = page.getByTestId("hub-playlists").first();
  await expect(hubExplorar.getByRole("region", { name: "Mais playlistados" })).toBeVisible({ timeout: 20_000 });
  await expect(hubExplorar.getByRole("region", { name: "Seleção radioOn" })).toHaveCount(0);
});

// Tema da semana (#122, fase 2, item 3): banner do tema e playlists marcadas (a demonstração marca as 3).
test("Tema da semana: seção comum com playlists marcadas e sem convite para criar", async ({ page }) => {
  await page.goto("/explorar");
  const tema = page.getByTestId("hub-tema").first();
  await expect(tema).toBeVisible({ timeout: 20_000 });
  await expect(tema.getByRole("link", { name: /Monte a sua/ })).toHaveCount(0);
  const marcadas = tema.getByRole("list", { name: "Playlists com o tema" });
  await expect(marcadas.getByRole("listitem")).toHaveCount(3);
  await marcadas.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/playlist\/[0-9a-f-]{36}/, { timeout: 20_000 });
});

// Curadores oficiais (#122, fase 2, item 2): perfis virtuais da radioOn que assinam a Seleção de cada gênero.
test("curador oficial: assina a Seleção do gênero e tem perfil com selo, sem botão Seguir", async ({ page }) => {
  await page.goto("/playlist/radioon-genero-jazz");
  const curador = page.getByTestId("selecao-curador").first(); // streaming pode duplicar por instantes
  await expect(curador).toContainText("radioOn Jazz", { timeout: 20_000 });
  await curador.click();
  await expect(page).toHaveURL(/\/perfil\/00000000-0000-4000-8000-0000000001[0-9a-f]{2}$/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: "radioOn Jazz" }).first()).toBeVisible();
  await expect(page.getByTestId("selo-curador-oficial").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Jazz na radioOn/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Seguir/ })).toHaveCount(0);
});

test("gaveta lateral: abre pelo menu, fecha por toque fora e pelo Esc; logo rola ao topo", async ({ page }) => {
  await radioCarregada(page);
  const abrir = page.getByRole("button", { name: "Abrir menu" });
  await abrir.click();
  const gaveta = page.getByRole("dialog", { name: "Menu" });
  await expect(gaveta.getByRole("link", { name: "Termos" })).toBeVisible();
  await expect(gaveta.getByRole("link", { name: "Privacidade" })).toBeVisible();
  await page.getByRole("button", { name: "Fechar menu" }).click({ position: { x: 5, y: 300 } });
  await expect(gaveta).toBeHidden();
  await abrir.click();
  await expect(gaveta).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(gaveta).toBeHidden();
  // Logo na Home: rola ao topo sem recarregar.
  await page.evaluate(() => window.scrollTo(0, 800));
  await page.getByRole("link", { name: "radioOn, início" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
});

test("logo em outra tela volta à Rádio sem recarregar a página e mede o tempo", async ({ page }, info) => {
  await radioCarregada(page);
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Explorar" }).click();
  await expect(page.getByRole("heading", { name: "Explorar" })).toBeVisible();
  // Marca na janela: some se a navegação recarregar a página inteira.
  await page.evaluate(() => ((window as unknown as { __semRecarga: boolean }).__semRecarga = true));
  const inicio = Date.now();
  await page.getByRole("link", { name: "radioOn, início" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("region", { name: "No ar", exact: true })).toBeVisible({ timeout: 20_000 });
  const ms = Date.now() - inicio;
  info.annotations.push({ type: "logo-ms", description: String(ms) });
  console.log(`[medida] logo → Rádio pronta em ${ms} ms`);
  expect(await page.evaluate(() => (window as unknown as { __semRecarga?: boolean }).__semRecarga)).toBe(true);
  // Segundo toque logo em seguida: a Rádio já está no cache do cliente (staleTimes), sem esqueleto.
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Explorar" }).click();
  await expect(page.getByRole("heading", { name: "Explorar" })).toBeVisible();
  const inicio2 = Date.now();
  await page.getByRole("link", { name: "radioOn, início" }).click();
  await expect(page.getByRole("region", { name: "No ar", exact: true })).toBeVisible();
  console.log(`[medida] logo → Rádio (cache do cliente) em ${Date.now() - inicio2} ms`);
});

test("Biblioteca: visitante vê o convite para criar conta", async ({ page }) => {
  await radioCarregada(page);
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Biblioteca" }).click();
  await expect(page).toHaveURL(/\/biblioteca/);
  await expect(page.getByRole("heading", { name: "Biblioteca" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Entre na radioOn" })).toBeVisible({ timeout: 20_000 });
  await page.goto("/meus-envios");
  await expect(page).toHaveURL(/\/login\?next=%2Fmeus-envios/);
});

test("Seguir: visitante toca Seguir e o painel de login volta ao perfil; /seguindo exige conta", async ({ page }) => {
  const perfil = "/perfil/00000000-0000-4000-8000-000000000201";
  await page.goto(perfil);
  // Só o visível: durante o streaming o conteúdo novo existe por instantes oculto, antes da troca.
  const seguir = page.locator("[data-testid=botao-seguir]:visible");
  await expect(seguir).toHaveText(/Seguir/, { timeout: 20_000 });
  await expect(seguir).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await seguir.click();
  const painel = page.getByTestId("login-contextual");
  await expect(painel).toBeVisible();
  await expect(painel.locator('input[name="next"]')).toHaveValue(perfil);
  await expect(page).toHaveURL(perfil);
  await page.goto("/seguindo");
  await expect(page).toHaveURL(/\/login\?next=%2Fseguindo/);
});

test("Login contextual: Criar playlist abre o painel inferior (Google primeiro) e fecha sem sair da tela", async ({ page }) => {
  await radioCarregada(page);
  await expect(page.getByTestId("sessao-lida")).toHaveAttribute("data-conta", "0", { timeout: 20_000 });
  await page.getByRole("navigation", { name: "Principal" }).getByRole("button", { name: "Criar" }).click();
  await page.getByRole("dialog", { name: "Criar" }).getByRole("link", { name: "Playlist" }).click();
  const painel = page.getByRole("dialog", { name: "Entre na radioOn" });
  await expect(painel).toBeVisible();
  await expect(painel.getByText("Entre para criar e publicar suas playlists.")).toBeVisible();
  const botoes = painel.getByRole("button");
  await expect(botoes.filter({ hasText: "Entrar com Google" })).toBeVisible();
  await expect(painel.locator('input[name="next"]')).toHaveValue("/playlist/nova");
  await expect(painel.getByRole("link", { name: "Termos" })).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  await expect(page).toHaveURL("/");
});

test("Trilhos: próximo card cortado na borda e Ver tudo abre a lista completa", async ({ page }) => {
  await page.goto("/explorar");
  const secao = page.getByRole("region", { name: "Para você", exact: true });
  await expect(secao).toBeVisible({ timeout: 20_000 });
  const lista = secao.getByRole("list");
  const itens = lista.getByRole("listitem");
  const [caixa, terceiro] = await Promise.all([lista.boundingBox(), itens.nth(2).boundingBox()]);
  // Sem barra visível; o terceiro card começa dentro da área visível e termina fora dela (cortado na borda).
  expect(terceiro!.x).toBeLessThan(caixa!.x + caixa!.width);
  expect(terceiro!.x + terceiro!.width).toBeGreaterThan(caixa!.x + caixa!.width);
  const total = await itens.count();
  const verTudo = secao.getByRole("button", { name: "Ver tudo" });
  if (total > 8) {
    await verTudo.click();
    await expect(secao.getByRole("button", { name: "Ver menos" })).toHaveAttribute("aria-expanded", "true");
    // Em grade, todos os cards cabem na largura da tela.
    const ultimo = await itens.last().boundingBox();
    expect(ultimo!.x + ultimo!.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) + 1);
  } else {
    await expect(verTudo).toHaveCount(0);
  }
});

// #258: anterior · play/pause · próxima no Player On e deslizar no mini player (direita = anterior, esquerda = próxima).
test("Player On e mini player: voltar e avançar faixa por botão e por gesto", async ({ page }) => {
  await radioCarregada(page);
  const noAr = page.getByRole("region", { name: "No ar", exact: true });
  // O cartão tem ⏮ ▶ ⏭ em linha própria (#455), além do mini player e do player cheio.
  await noAr.getByTestId("play").click();
  const mini = page.getByTestId("mini-player");
  await expect(mini.getByRole("button", { name: "Pausar" })).toBeVisible({ timeout: 15_000 });
  const titulo = noAr.getByTestId("titulo-no-ar");
  const primeira = (await titulo.textContent()) ?? "";

  await noAr.getByRole("button", { name: "Próxima faixa" }).click();
  await expect(titulo).not.toHaveText(primeira);
  await noAr.getByRole("button", { name: "Faixa anterior" }).click();
  await expect(titulo).toHaveText(primeira);

  // Gesto no mini player: esquerda avança, direita volta.
  const faixa = mini.getByTestId("mini-faixa");
  const arrastar = async (dx: number) => {
    const c = (await faixa.boundingBox())!;
    const y = c.y + c.height / 2;
    const x0 = c.x + c.width / 2;
    await page.mouse.move(x0, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(x0 + (dx * i) / 8, y);
    await page.mouse.up();
  };
  await arrastar(-120);
  await expect(titulo).not.toHaveText(primeira);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await arrastar(120);
  await expect(titulo).toHaveText(primeira);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("compartilhar: botão na faixa abre o painel com redes e link (#308)", async ({ page }) => {
  await page.goto(`/faixa/${FAIXA_DEMO}`);
  await page.getByTestId("botao-compartilhar").click();
  const painel = page.getByRole("region", { name: "Compartilhar" });
  await expect(painel).toBeVisible();
  await expect(painel.getByRole("link", { name: "X" })).toHaveAttribute("href", /^https:\/\/x\.com\/intent\/post\?text=/);
  await expect(painel.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", new RegExp(`faixa%2F${FAIXA_DEMO}`));
  await painel.getByRole("button", { name: "Fechar painel" }).click();
  await expect(painel).toHaveCount(0);
});

test("compartilhar: botão no perfil abre o painel com o link do perfil (#308)", async ({ page }) => {
  const perfil = "00000000-0000-4000-8000-000000000201";
  await page.goto(`/perfil/${perfil}`);
  await page.getByRole("button", { name: "Compartilhar perfil" }).click();
  const painel = page.getByRole("region", { name: "Compartilhar" });
  await expect(painel).toBeVisible();
  await expect(painel.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", new RegExp(`perfil%2F${perfil}`));
  await page.keyboard.press("Escape");
  await expect(painel).toHaveCount(0);
});
