import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// #428 fatia 1 (checkpoint de design): "Seu perfil" sem abas, modo Editar, "Seus números" e menu, fora de produção,
// com dados de demonstração. Prints nos 3 temas.

// Prints a 360 px (largura pedida pelo Julio).
test.use({ viewport: { width: 360, height: 780 } });

async function semGraves(page: Page, nome: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => ({ id: v.id, alvos: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
  expect(graves, `${nome}: violações graves do axe`).toEqual([]);
}

for (const tema of ["original", "grafite", "azul"] as const) {
  test(`seu perfil, editar, seus números e menu (${tema})`, async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    await page.addInitScript((t) => {
      localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
      sessionStorage.setItem("radioon_abertura", "1");
    }, tema);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const print = async (nome: string, fullPage = true) =>
      testInfo.attach(`${testInfo.project.name}-428-${nome}-${tema}`, { body: await page.screenshot({ fullPage }), contentType: "image/png" });

    // Visitante: página corrida, sem abas nem gestão.
    await page.goto("/prototipo/perfil-v3?ver=visitante");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "Lia Norte" })).toBeVisible();
    await expect(main.getByRole("radiogroup")).toHaveCount(0);
    await expect(main.getByRole("button", { name: "Seguir" })).toBeVisible();
    await expect(main.getByTestId("editar-perfil")).toHaveCount(0);
    await expect(main.getByTestId("seus-numeros")).toHaveCount(0);
    await expect(main.getByRole("button", { name: /^Ações de/ })).toHaveCount(0);
    await semGraves(page, "visitante");
    await print("visitante");

    // Dono: igual + Editar perfil e Seus números.
    await page.goto("/prototipo/perfil-v3?ver=dono");
    await expect(main.getByTestId("editar-perfil")).toBeVisible();
    await expect(main.getByTestId("seus-numeros")).toHaveAttribute("href", "/prototipo/numeros");
    await expect(main.getByRole("button", { name: "Seguir" })).toHaveCount(0);
    await expect(main.getByTestId("ajustes-artista")).toHaveCount(0);
    await semGraves(page, "dono");
    await print("dono");

    // Modo Editar: gestão só aqui.
    await main.getByTestId("editar-perfil").click();
    await expect(main.getByTestId("ajustes-artista")).toBeVisible();
    await expect(main.getByRole("button", { name: "Ações de Sinal âmbar" })).toBeVisible();
    await expect(main.getByRole("button", { name: "Tirar Estúdio dos destaques" })).toBeVisible();
    await semGraves(page, "editar");
    await print("editar");
    await main.getByTestId("pronto").click();
    await expect(main.getByTestId("ajustes-artista")).toHaveCount(0);

    // Seus números: só estatística, período + abas dos papéis.
    await page.goto("/prototipo/numeros");
    for (const [aba, bloco] of [["Ouvinte", "De onde vem o que você ouve"], ["Artista", "De onde vêm os ouvintes"], ["Playlister", "Faixas que seguram o ouvinte"]] as const) {
      await page.getByRole("radio", { name: aba }).click();
      await expect(main.getByRole("heading", { name: bloco })).toBeVisible();
      await expect(main.getByText(/Novo destaque|Suas faixas|Suas playlists|Fora do perfil|story de bio/i)).toHaveCount(0);
      await semGraves(page, `números ${aba}`);
      await print(`numeros-${aba.toLowerCase()}`);
    }
    await page.getByRole("radio", { name: "30 dias" }).click();
    await expect(main.getByRole("heading", { name: "Escutas por semana" })).toBeVisible();
    await print("numeros-30-dias");

    // Menu: foto abre "Seu perfil"; "Seus números" abre o painel.
    await page.goto("/prototipo/perfil-v3?ver=menu");
    const menu = page.getByTestId("menu-previa");
    await expect(menu.getByRole("link", { name: "Seus números" })).toHaveAttribute("href", "/prototipo/numeros");
    await print("menu", false);
  });
}
