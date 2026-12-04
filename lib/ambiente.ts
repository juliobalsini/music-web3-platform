// Ambiente de execução. Padrão SEGURO: é produção, a não ser que algo diga o contrário.
// Não depende de variável da Vercel: no Cloudflare `VERCEL_ENV` não existe (#276, #293).
const NAO_PRODUCAO = new Set(["preview", "test", "development"]);

export function ehProducao(env: Record<string, string | undefined> = process.env): boolean {
  if (env.NODE_ENV !== "production") return false; // testes unitários, `next dev`
  const app = env.APP_ENV?.trim().toLowerCase();
  if (app && NAO_PRODUCAO.has(app)) return false;
  // Compatibilidade com prévias da Vercel (VERCEL_ENV só existe lá).
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production") return false;
  return true;
}
