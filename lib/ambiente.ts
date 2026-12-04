// Ambiente de execução. Padrão SEGURO: é produção, a não ser que algo diga o contrário.
// Não depende de variável da Vercel: no Cloudflare `VERCEL_ENV` não existe (#276, #293).
// No Worker do OpenNext `process.env` não traz NODE_ENV em tempo de execução: o Next só troca o
// literal `process.env.NODE_ENV` no build. Por isso ele é lido literalmente e a ausência vale produção (#295).
const NAO_PRODUCAO = new Set(["preview", "test", "development"]);

type Env = Record<string, string | undefined>;

function envPadrao(): Env {
  return {
    NODE_ENV: process.env.NODE_ENV, // literal: substituído no build
    APP_ENV: process.env.APP_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
  };
}

export function ehProducao(env: Env = envPadrao()): boolean {
  const node = env.NODE_ENV?.trim().toLowerCase();
  if (node === "development" || node === "test") return false; // testes unitários, `next dev`
  const app = env.APP_ENV?.trim().toLowerCase();
  if (app && NAO_PRODUCAO.has(app)) return false;
  // Compatibilidade com prévias da Vercel (VERCEL_ENV só existe lá).
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "production") return false;
  return true;
}
