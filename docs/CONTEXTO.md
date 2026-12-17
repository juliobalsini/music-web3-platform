# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261215010000_story_interativos` (aditiva; `migracao` roda no merge e pede a aprovação do ambiente `producao-db`).
- **Áudio:** B2 + proxy `radioon-audio.radioon.workers.dev` (cache em KV) ligado desde 2026-11-14 (DECISIONS 93).
- **Entregue:** ciclos 0–5, Fase UX, redesenho mobile, Fases A–C, Stories v2, Navegação v2, Configurações fatia 1,
  Login v2 (fatias 1–2), Playlists v2 (fases 1–2), Skills de qualidade + axe + Lighthouse (aviso), Aparência (destaque,
  texto maior, animações, tema claro/automático), Som (equalizador), exportar dados, Seus gostos, foto própria do perfil,
  primeiro acesso com gostos. CI verde na `main`.
- **Sprint 2026-51** (#379) aprovado em 14/12 13:27 (de novo às 17:27); itens 3 (Next 16.5.1, #384), 4 (#382) e 5 (#383) em produção. PR protegido semanal: nenhum pendente.
- **Fila (issues):** #405 fatia 3 (edição no lugar + links, PR `item-405-edicao`, migration `20261217000000_perfil_links`,
  DECISIONS 182). #406 aprovada (17/12: só estatística, abas dos papéis conquistados, sem linhas zeradas, sem anel).
  #419/#420/#421 (Caixa 17/12, sobrepostas: #421 cobre as três) — Recompensas fora do menu, avatar 40 px na base da
  marca, envio em revelação progressiva. #354 espera dados (~18/12). Pausadas: #399, #407–#410, #414.
- **Limite de uso:** 15/12 11:57 BRT (5 h; retomada 18:30 UTC).
- **Vercel:** em 2026-11-24 o push do #217 não gerou deploy (sem status no commit). Correção sem o Julio: `POST /v13/deployments`
  com `gitSource` (github, `ref` main, `sha`) e `target: production`, com o `VERCEL_TOKEN` do agente; conferir `/api/health`.

## Fila

Legenda: `[ ]` livre · `[~]` em andamento · `[x]` concluído · `[!]` bloqueado. Ordem do **Sprint 2026-48** (#213, aprovado em 24/11).

- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatias 1–4 em produção (#360, #362, #363, #364; DECISIONS 155); fatia 5 (RUM + painel, #377, DECISIONS 162) e fatia 6 (tempo por consulta no log + `Server-Timing: auth` no proxy, PR `item-354-server-timing`, DECISIONS 163). Falta: juntar ~1 semana de amostras (até ~18/12) e postar na #354 a tabela BR/US (TTFB e som, mediana/p75) e o resumo dos `[tempo] consulta` (Workers Logs); Cache API só com domínio próprio.
- [x] **#271 Ciclo de vida** — itens 4 (#301), 5–6 (#370), fatia 1 (#374) e fatia 2 (PR `item-271-destaques`, DECISIONS 160: Destaques no Arquivo e no perfil, arquivar/republicar playlist, E2E do item 7). Pendente opcional: remover destaque (exige migration aditiva).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-17. **#406 fatia 2:** consultas reais por papel em `/minha-radio` com os blocos de
`components/painel-v2-prototipo.tsx`; abas só dos papéis conquistados (um papel: sem barra); linha sem dado some; só
números/gráficos/fotos/capas (sem metas, pontos, ajuda, botões nem anel de perfil); apagar `app/prototipo/painel-v2`,
`components/perfil-v2-prototipo.tsx` e o e2e do protótipo. Reaproveitar `lib/perfil/publico-queries.ts`.
Depois **#421** (fecha #419/#420): (1) tirar Recompensas do menu (`components/menu*`, selo Novo, folha; manter tabela),
DECISIONS + comentário em #399/#407/#414; (2) topo: avatar 40 px e ícone de menu com a base na linha de base do texto
"radioOn" (print 360 px com linha guia, 3 temas, logado/deslogado); (3) envio em revelação progressiva (substitui as 4
etapas da #386, `app/enviar`). #405 resta só conferir em produção a edição (migration aplicada pelo `migracao`).
Prints: script em `$RUNNER_TEMP` (copiar para a raiz antes de rodar, por causa do `@playwright/test`), cookie
`radioon_demo_perfil=1` para ser dono da Lia Norte. (a) #354 a partir de ~18/12: tabela BR/US do RUM na #354.
E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright
install chromium`; antes de novo build, matar o servidor por PID com `for p in $(pgrep next-server); do kill $p; done`;
`pkill -f` mata o próprio shell). `/api/health` falha local (sem SHA): esperado.
