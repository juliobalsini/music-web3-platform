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

2026-12-30 (2): #497 aprovada e mergeada (#503). Caixa 8232363068 → issues #506 (Vibes v2, complexa, PR em RASCUNHO com prints 360 px e GIF; **depois de ready, empurrar commit novo** pois o gate lê o evento de rascunho antigo e pula o merge) e #507 (aba Você = perfil + gaveta ☰; ajusta #504). Próximo: #507 (menor), depois #506.

2026-12-30: #504 (urgente, da Caixa) feita no PR `item-504-radio-explorar-antes` (DECISIONS 210): Rádio e Explorar como antes da nav v3, Salvos em `/voce/salvos`. Sem Supabase local: sem prints nem E2E locais; o gate valida (se falhar, ajustar `e2e/stories-bio-mobile-visual.spec.ts`, restaurado da versão de cartões, e `nav3-475`). Prints 360 px dos 3 temas pendentes (pedidos na issue). #497 segue aguardando o aprovado do Julio (PR #503 rascunho).

2026-12-29 (3): #497 só Vibes (correção do Julio): o gate mergeou o 1º PR (#500) sozinho por não estar em rascunho; revertido no #502. Mudança refeita no **PR #503 em rascunho** (prints em `prints/497-f1`; DECISIONS 208), **aguarda o "aprovado" do Julio na issue #497**. Ao aprovar: `git rebase origin/main` no branch `item-497-vibes-escala-v2` (conflito esperado só em DECISIONS.md: manter 208 e 209), `gh pr ready 503`, gate mergeia, fechar #497. **Regra: item com checkpoint "aprovado antes do merge" abre PR com `--draft`.** #498 entregue (PR #501: pinça 40–200 %, gesto por transform direto, E2E com dois toques via CDP; GIF em `prints/498-f1`; DECISIONS 209). Depois: fila vazia → propor itens do `docs/PLANO.md`.

2026-12-29 (2): #496 feita (PR `item-496-player-ancora`: Player On âncora, stories abaixo; DECISIONS 207; sem prints locais, gate valida). Fila: #497 (complexa, 1ª fatia com checkpoint do Julio: Vibes, mini player e perfil do artista) e #498 (gestos no editor de stories, GIF antes do merge).

2026-12-29: `radio.spec.ts` migrou para a nav v3 e `e2e/nav-legada.ts` foi removido (PR `qualidade-e2e-radio-v3`; sem Supabase local não deu para rodar o spec, o gate valida: se falhar, ajustar o teste apontado — nav v3, Biblioteca→Explorar › Seus salvos, "Home segue a ordem"). Removidos: Stories na linha do Explorar e gaveta ☰ (sem equivalente v3; visor coberto por `stories-mobile-visual`). Item #475 de migração de E2E concluído; próximo: fila vazia, propor itens do `docs/PLANO.md`.

2026-12-28 (3): `stories-interativos-mobile-visual` migrou (PR `qualidade-e2e-interativos-v3`; testes do visor abrem pela Rádio com cookie `radioon_demo_segue`; sem rodar local, valida o gate). Resta `radio.spec.ts` com `usarNavLegada` (+ `nav-legada.ts`); próximo: migrar `radio.spec.ts` e remover `nav-legada.ts`.
