import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// #406 fatia 1 (checkpoint de design): painéis do dono v2 fora de produção, com dados de demonstração.

test("painéis v2: três papéis em infográficos, sem metas, pontos nem textos de ajuda", async ({ page }, testInfo) => {
  await page.addInitScript(() => sessionStorage.setItem("radioon_abertura", "1"));
  // Sem o deslize do indicador das abas: o axe mediria o contraste no meio da transição.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/prototipo/painel-v2");
  for (const [aba, bloco] of [["Ouvinte", "Minutos por dia"], ["Artista", "De onde vêm os ouvintes"], ["Playlister", "Crescimento semanal"]] as const) {
    await page.getByRole("radio", { name: aba }).click();
    await expect(page.getByRole("heading", { name: bloco })).toBeVisible();
    await expect(page.getByRole("main").getByText(/pontos|meta|como funciona|como ganhar|de onde vêm os números/i)).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => ({ id: v.id, alvos: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
    expect(graves, `${aba}: violações graves do axe`).toEqual([]);
    await testInfo.attach(`${testInfo.project.name}-406-${aba}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  }
  // Artista: o que falta no perfil leva direto à ação.
  await page.getByRole("radio", { name: "Artista" }).click();
  await expect(page.getByRole("link", { name: "Adicionar 2ª faixa" })).toHaveAttribute("href", "/enviar");
});
