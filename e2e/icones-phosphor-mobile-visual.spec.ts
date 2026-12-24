import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { usarNavLegada } from "./nav-legada";

// #475: barra anterior (reversão por `radioon_nav3=0`); ver e2e/nav-legada.ts.
usarNavLegada(test);

// Ícones Phosphor em toda a plataforma (#387, fatia 2): a nav inferior e as telas principais usam Phosphor (viewBox 256),
// sem nenhum ícone lucide; a aba atual tem o ícone preenchido (peso fill). Prints nos 3 temas a 360 px.

async function foto(page: Page, nome: string, testInfo: TestInfo) {
  const dir = process.env.PRINTS_DIR;
  const body = await page.screenshot(dir ? { path: `${dir}/${testInfo.project.name}-${nome}.png` } : undefined);
  await testInfo.attach(`${testInfo.project.name}-${nome}`, { body, contentType: "image/png" });
}

for (const tema of ["original", "grafite", "azul"] as const) {
  test(`ícones Phosphor na nav e nas telas principais (${tema})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "android", "um projeto basta: a largura é fixada aqui");
    await page.setViewportSize({ width: 360, height: 780 });
    await page.addInitScript((t) => {
      sessionStorage.setItem("radioon_abertura", "1");
      localStorage.setItem("radioon:prefs", JSON.stringify({ tema: t }));
    }, tema);

    for (const [rota, nome] of [["/", "Rádio"], ["/explorar", "Explorar"], ["/biblioteca", "Biblioteca"]] as const) {
      await page.goto(rota);
      const nav = page.getByTestId("nav-inferior");
      await expect(nav).toBeVisible({ timeout: 20_000 });
      const ativa = nav.locator('a[aria-current="page"]');
      await expect(ativa).toHaveText(nome);
      await expect(ativa.locator("svg")).toHaveAttribute("viewBox", "0 0 256 256");
      // Todos os ícones da nav são Phosphor, e nenhum ícone lucide sobrou na tela.
      for (const v of await nav.locator("svg").evaluateAll((s) => s.map((e) => e.getAttribute("viewBox")))) expect(v).toBe("0 0 256 256");
      await expect(page.locator("svg.lucide")).toHaveCount(0);
      await foto(page, `icones-${tema}-${nome.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}`, testInfo);
    }

    // Preenchido x regular: o ícone do Explorar muda de desenho ao virar a aba atual.
    const desenho = () => page.getByTestId("nav-inferior").getByRole("link", { name: "Explorar" }).locator("svg").innerHTML();
    await page.goto("/biblioteca");
    await expect(page.getByTestId("nav-inferior")).toBeVisible({ timeout: 20_000 });
    const regular = await desenho();
    await page.goto("/explorar");
    await expect(page.getByTestId("nav-inferior").locator('a[aria-current="page"]')).toHaveText("Explorar");
    expect(await desenho()).not.toBe(regular);
  });
}
