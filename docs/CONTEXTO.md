# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261218000000_escuta_origem` (#427) (aditiva; aplicada em 17/12).
- **Áudio:** B2 + proxy `radioon-audio.radioon.workers.dev` (cache em KV) ligado desde 2026-11-14 (DECISIONS 93).
- **Entregue:** ciclos 0–5, Fase UX, redesenho mobile, Fases A–C, Stories v2, Navegação v2, Configurações fatia 1,
  Login v2 (fatias 1–2), Playlists v2 (fases 1–2), Skills de qualidade + axe + Lighthouse (aviso), Aparência (destaque,
  texto maior, animações, tema claro/automático), Som (equalizador), exportar dados, Seus gostos, foto própria do perfil,
  primeiro acesso com gostos. CI verde na `main`.
- **Sprint 2026-51** (#379) aprovado em 14/12 13:27 (de novo às 17:27); itens 3 (Next 16.5.1, #384), 4 (#382) e 5 (#383) em produção. PR protegido semanal: nenhum pendente.
- **Fila (issues):** #436 (urgente) aprovada e em produção (#439). #428 (urgente) aprovada em 18/12: fatia 2 no PR
  `item-428-perfil` (DECISIONS 192), fatia 3 concluída (#444, #446 e PR `item-428-unificar`, DECISIONS 193–194; prints em `prints/428-f2`); issue fechada.
  #445 criada do pacote 7842265958 da Caixa e concluída em 18/12. #441 (PR #452) e #442 (PR `item-442-editor`) aprovadas em
  18/12 18:51 UTC e entregues (DECISIONS 199–200). #443 aprovada em 18/12 18:51 UTC e entregue (PR `item-443-editor-v3`, DECISIONS 201). #427: migration `escuta_origem` aplicada
  (`migracao` ok em 17/12 20:52 UTC). #431–#433 entregues (DECISIONS 188–190).
  #405, #406 e #421 concluídas (#422–#424 e PR `item-421-envio-progressivo`, DECISIONS 184–185);
  #419/#420 fechadas como duplicadas (pacote 7812679757 → #425). #354 fechada em 18/12 (tabela RUM BR/US postada).
  Pausadas: #399, #407–#410, #414.
- **Limite de uso:** 17/12 13:27 BRT (5 h; retomada 19:50 UTC) e 17/12 19:26 BRT (5 h; retomada 01:00 UTC de 18/12).
- **Vercel:** em 2026-11-24 o push do #217 não gerou deploy (sem status no commit). Correção sem o Julio: `POST /v13/deployments`
  com `gitSource` (github, `ref` main, `sha`) e `target: production`, com o `VERCEL_TOKEN` do agente; conferir `/api/health`.

## Fila

Legenda: `[ ]` livre · `[~]` em andamento · `[x]` concluído · `[!]` bloqueado. Ordem do **Sprint 2026-48** (#213, aprovado em 24/11).

- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [x] **#354 Desempenho por país** — fatias 1–6 em produção (DECISIONS 155, 162, 163). Fechada em 18/12: RUM 24 visitas, BR resposta 0,88/1,68 s, US 0,53/0,87 s, som 1,25/1,44 s. Cache API só com domínio próprio (reabrir como item novo).
- [x] **#271 Ciclo de vida** — itens 4 (#301), 5–6 (#370), fatia 1 (#374) e fatia 2 (PR `item-271-destaques`, DECISIONS 160: Destaques no Arquivo e no perfil, arquivar/republicar playlist, E2E do item 7). Pendente opcional: remover destaque (exige migration aditiva).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-24. **#475** (Navegação v3, `fila`): fatia 1 no PR rascunho #476 (`item-475-nav-v3-telas`, cookie `radioon_nav3=1`), checkpoint de design postado em 23/12 21:28 UTC; **aguarda o "aprovado" do Julio na #475** (depois: GIF do deslize, pré-carregar card, Player On retomando ao sair de Vibes, Seus salvos completo, remover Biblioteca + redirect `/biblioteca`, topo só com a marca, CLAUDE.md e DECISIONS). Antes de continuar, `git rebase origin/main` no branch. Pendente do Julio: #472 (migrations `bio_150` e `capa_perfil` fora da allowlist; produção degrada sem a coluna `capa_key`). Sprint 2026-52 (#464), item 3 (qualidade): PR `qualidade-capa-ouca` (botão da capa sem classes em conflito, erro do Ouça primeiro com `Mensagem`, remover capa com 2º toque, E2E da gaveta da capa). Sem aprovação na #475: fila vazia, não encadear. Antes: 2026-12-23. **#473** (urgente, pacote 8008549873 da Caixa) no PR `item-473-vinil-clima`: `CapaPlayer` (vinil sem foto, capa parada com foto; luz âmbar removida) e chips de clima no editor de playlist (DECISIONS 205); #462/#466 fechadas, run do gate de `item-459-bio-focada` cancelado. Pendente do Julio: #472 (migrations `bio_150` e `capa_perfil` fora da allowlist da `migracao`, aplicar manualmente). Novo hábito: ler comentários novos do Julio também em issues fechadas da última semana. Depois: Sprint 2026-52 (#464). Antes: 2026-12-18. Issues `fila`: **#459** (editar perfil por toques) fatia 1 no PR `item-459-bio` (bio 150 + editor focado + atalhos das faltas; migration `20261218100000_bio_150`, DECISIONS 203). **#459 fatia 2** (PR `item-459-cidade`): sugestões de cidade a partir de 3 letras (`lib/perfil/cidades.ts`) e chips de gêneros/climas (até 5) para todos os perfis. **#459 fatia 3** (PR `item-459-foto`): gaveta da foto (`components/gaveta-foto.tsx`: câmera, galeria, usar a do Google) como alvo de toque (`FotoNoLugar`), atalho das faltas abre a gaveta. **#459 fatia 4** (PR `item-459-ouca`): "Trocar faixa" no Ouça primeiro (`TrocarOucaPrimeiro`, action `definirOucaPrimeiro`). **#459 fatia 5** (PR `item-459-e2e`): E2E do fluxo completo (foto, cidade, 3 gêneros, bio); #459 concluída. **#460** entregue (PR `item-460-capa`, DECISIONS 204; migration `20261222000000_capa_perfil` aditiva, aplicada pela `migracao` após o merge; conferir). Próximo: fila vazia; seguir o Sprint 2026-52 (#464). Sprint 2026-52 (#464) aprovado em 22/12 19:05 UTC. Antes: #455/#456 entregues (conferir E2E). Ler comentários do Julio no Sprint 2026-51 (#379) e na Caixa (#128); segunda 21/12: Sprint 2026-52 + auditoria semanal.
Prints: spec temporária `e2e/zz-prints-mobile-visual.spec.ts` (o projeto `android` só casa `mobile-visual`; `--workers=1`), cookie
`radioon_demo_perfil=1` para ser dono da Lia Norte.
E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright
install chromium`; antes de novo build, matar o servidor por PID com `for p in $(pgrep next-server); do kill $p; done`;
`pkill -f` mata o próprio shell). `/api/health` falha local (sem SHA): esperado.
