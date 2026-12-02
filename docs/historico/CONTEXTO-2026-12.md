
## Execuções movidas em 2026-12-02

- 2026-11-25 (50ª) — #120: SMTP feito pelo Julio (24/11); login por código ligado no PR `item-120-codigo-ligado`. Sprint 2026-48 sem item pendente.
- 2026-11-24 (49ª) — Sprint 2026-48 aprovado. TS 6 / `@types/node` 26 no PR `deps-ts6` (typecheck, testes e build verdes sem mudar código).
- 2026-11-24 (48ª) — Sprint 2026-48 sem aprovação. #212 mergeado (trava); #78 fechada (Fase C). Fatia 3 (#217) em produção (deploy criado pela API: webhook falhou).
- 2026-11-24 (47ª) — Sprint 2026-48 sem aprovação; #212 aguarda a trava. Revisão pré-beta fatia 2 no PR `revisao-pre-beta-2`.
- 2026-11-23 (46ª) — Sprint 2026-48 sem aprovação; #212 aguarda a trava. Revisão pré-beta fatia 1 no PR `revisao-pre-beta`.
- 2026-11-23 (45ª) — Segunda: auditoria (4 baixos conhecidos), #211 (Dependabot minor) mergeado, Sprint 2026-48 (#213),
- 2026-11-18 (44ª) — Caixa de entrada: pacote das 21:10 virou a #206 (urgente). #206 (instalar o app) no PR `item-206-instalar`.
- 2026-11-18 (43ª) — #147 em produção (#204). #122: E2E logado do editor de playlist no PR `item-122-e2e-editor` (sem migration).

## Próximo passo (execuções 54ª–58ª, movido na 60ª)

0. 2026-12-02 (58ª): #246 feito (PR #241 atualizado sobre a main; espera a trava). #247 (capas: reverte #243 e 8 ícones musicais) no PR `item-247-capas-icones`. Fila: #248 (story de bio), #249 (editor de story, complexa), #236 (faltam "Ver tudo" e cards cortados), #238.
0. 2026-12-02 (56ª): #239 no PR #241 (protegido, espera a trava). #235 (capas v2, itens 1–6 + OG) no PR `item-235-capas-v2`; falta no #235 só o cartão 9:16/mosaico (item 7). Próximos: #236, #238.
   2026-12-01 (55ª): pacotes da #128 (7312891817, 7313724077, 7326251145) → #237, #238, #239. #237 no PR `item-237-player-on`; depois #239, #235, #236, #238.
   (54ª): #231 em produção (PR #233). #232 (temas + EQ ao vivo) no PR `item-232-temas-eq`. Próximo: conferir
   a fila; sem item livre, Sprint 2026-49 item 1 (JS não usado no LCP; a fonte mono já não é pré-carregada).
0. 2026-12-02 (59ª): #247, #236, #238 em produção; #248 fatia 1 aplicada, fatia 2 no PR `item-248-bio-interacoes`
   (`bio.ref` = uuid da linha; id virtual segue como chave de "visto"; `.is("bio", null)` nas listagens de posts).
   Próximo: #249 fatia 1 — `app/story/novo` vira editor em tela cheia (novo `components/editor-story/*`), sem mudar a API
   `POST /api/stories` (body, image, trackId, clipStart). #241 segue esperando a trava.

## Movido do Próximo passo (63ª)
0. 2026-12-02 (61ª): #260, #261, #262 em produção; #249 fatia 4 no PR `item-249-selos` (ao mergear, comentar e fechar a
   #249). Fila `fila` vazia depois disso: seguir o item 2 abaixo (qualidade) ou o Sprint da semana.


3. 2026-11-30 (51ª): auditoria feita (4 baixos, GRANT a anon já coberto por teste); Sprint 2026-48 (#213) fechado; Sprint 2026-49 (#223) aprovado pelo Julio em 30/11 (52ª: item 3 Dependabot sem PR aberto; item 2 sem flakes nem falhas no CI das últimas 30 execuções; item 1 JS não usado do LCP segue livre). #221 fechada.

