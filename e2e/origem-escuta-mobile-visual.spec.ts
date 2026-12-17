import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// #427: origem das escutas e "faixas que seguram o ouvinte" nos painéis do dono, com os dados de demonstração da
// Lia Norte (cookie `radioon_demo_perfil=1`, só fora de produção; nada é lido nem gravado no banco).

for (const [aba, testIds] of [
  ["ouvinte", ["origem-ouvinte"]],
  ["artista", ["origem-artista", "stories-vistas", "stories-votos"]],
  ["playlister", ["faixas-que-seguram"]],
] as const) {
  test(`painel ${aba}: blocos da #427`, async ({ page, baseURL }, testInfo) => {
    await page.context().addCookies([{ name: "radioon_demo_perfil", value: "1", url: baseURL! }]);
    await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/minha-radio?aba=${aba}`);
    const painel = page.getByTestId(`painel-${aba}`).first();
    // O streaming pode duplicar o bloco por instantes: `first()` evita a violação de "strict mode".
    for (const id of testIds) await expect(painel.getByTestId(id).first()).toBeVisible({ timeout: 20_000 });
    if (aba !== "playlister") await expect(painel.getByTestId(testIds[0]).first()).toContainText("Rádio");
    const { violations } = await new AxeBuilder({ page }).include(`[data-testid="painel-${aba}"]`).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
    await painel.getByTestId(testIds[0]).first().scrollIntoViewIfNeeded();
    await testInfo.attach(`${testInfo.project.name}-427-${aba}`, { body: await page.screenshot(), contentType: "image/png" });
  });
}
