#!/usr/bin/env node
// Lista pacotes "aprovado: novas issues" da Caixa de entrada (#128) ainda sem resposta do agente
// que cite o id do comentário. Uso: node scripts/caixa-pendentes.mjs   (precisa do gh autenticado)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AUTOR = "juliobalsini";
const MARCADOR = "<!-- agente -->";
// Comentários até este id já foram conferidos à mão em 2026-12-01 (respostas antigas não citam ids).
export const ID_JA_CONFERIDO = 7326276037;

export function pendentes(comentarios, desdeId = ID_JA_CONFERIDO) {
  const respostas = comentarios.filter((c) => (c.body ?? "").includes(MARCADOR));
  return comentarios
    .filter(
      (c) =>
        c.user?.login === AUTOR &&
        !(c.body ?? "").includes(MARCADOR) &&
        (c.body ?? "").startsWith("aprovado: novas issues") &&
        Number(c.id) > desdeId &&
        !respostas.some((r) => r.body.includes(String(c.id))),
    )
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repo = process.env.GITHUB_REPOSITORY ?? "{owner}/{repo}";
  const saida = execFileSync("gh", ["api", `repos/${repo}/issues/128/comments`, "--paginate", "--slurp"], {
    encoding: "utf8",
  });
  const todos = JSON.parse(saida).flat();
  for (const c of pendentes(todos)) console.log(`${c.id} ${c.created_at}`);
}
