# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon-ten.vercel.app (Vercel `radioon`, pdx1; deploy a cada push na `main` com código).
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261202000000` (aplicada).
- **Áudio:** B2 + proxy `radioon-audio.radioon.workers.dev` (cache em KV) ligado desde 2026-11-14 (DECISIONS 93).
- **Entregue:** ciclos 0–5, Fase UX, redesenho mobile, Fases A–C, Stories v2, Navegação v2, Configurações fatia 1,
  Login v2 (fatias 1–2), Playlists v2 (fases 1–2), Skills de qualidade + axe + Lighthouse (aviso), Aparência (destaque,
  texto maior, animações, tema claro/automático), Som (equalizador), exportar dados, Seus gostos, foto própria do perfil,
  primeiro acesso com gostos. CI verde na `main`.
- **Sprint 2026-48** (#213) aprovado pelo Julio em 2026-11-24; #167 (2026-47) fechado. PR protegido da semana: #212 (mergeado).
- **Vercel:** em 2026-11-24 o push do #217 não gerou deploy (sem status no commit). Correção sem o Julio: `POST /v13/deployments`
  com `gitSource` (github, `ref` main, `sha`) e `target: production`, com o `VERCEL_TOKEN` do agente; conferir `/api/health`.

## Fila

Legenda: `[ ]` livre · `[~]` em andamento · `[x]` concluído · `[!]` bloqueado. Ordem do **Sprint 2026-48** (#213, aprovado em 24/11).

- [x] **PR protegido semanal #212** — mergeado em 2026-11-24 (trava aprovada): `ler-ctl` no `worker-deploy` + actions majors.
- [x] **#78 Fase C** — fechada em 2026-11-24: `ctl` com 4 escritas/dia (0,4% da cota), 16,7 MB no KV, 0 direto ao B2.
  Medir de novo após o beta: `gh workflow run worker-deploy.yml -f acao=ler-ctl` (sem trava).
- [x] **Revisão pré-beta (qualidade)** — fatias 1 (#215) e 2 (#216) em produção; fatia 3 em produção
  (#217; DECISIONS 131: TBT alto da Home era artefato do ambiente; Explorar em paralelo; favicon 63 → 20 KB).
- [x] **TypeScript 6 e `@types/node` 26** — PR `deps-ts6` (49ª): sem mudança de código nem do tsconfig (DECISIONS 132).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231 Perfil com identidades** — PR #233 mergeado (DECISIONS 134; E2E logado por cookie `radioon_demo_perfil`).
- [x] **#232 Temas + equalizador ao vivo** — PR #234 mergeado (DECISIONS 135).
- [x] **#237 Player On** (#240), **#235 Capas v2** (#243), **#247 capas com ícones** (#250) — em produção.
- [x] **#236 Trilhos** (#244, #251) e **#238 Topo/fundo único** (#245) — em produção; issues fechadas.
- [!] **#239 Caixa de entrada sem perda** (urgente) — PR #241 protegido, espera a trava do Julio.
- [~] **#248 Story de bio com interações** — fatia 1 (migration `stories.bio`, #252) aplicada; fatia 2 (visualizador, menu
  Ocultar, página/cartão) no PR `item-248-bio-interacoes`. Fechar a #248 ao mergear.
- [ ] **#249 Editor visual de story** (complexa) — fatiar: 1) editor 9:16 com fundos + texto por gesto; 2) foto com filtros;
  3) figurinha de música com trecho de 15 s; 4) publicar + compartilhar.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

0. 2026-12-02 (58ª): #246 feito (PR #241 atualizado sobre a main; espera a trava). #247 (capas: reverte #243 e 8 ícones musicais) no PR `item-247-capas-icones`. Fila: #248 (story de bio), #249 (editor de story, complexa), #236 (faltam "Ver tudo" e cards cortados), #238.
0. 2026-12-02 (59ª): #247, #236, #238 em produção; #248 fatia 1 aplicada, fatia 2 no PR `item-248-bio-interacoes`
   (`bio.ref` = uuid da linha; id virtual segue como chave de "visto"; `.is("bio", null)` nas listagens de posts).
   Próximo: #249 fatia 1 — `app/story/novo` vira editor em tela cheia (novo `components/editor-story/*`), sem mudar a API
   `POST /api/stories` (body, image, trackId, clipStart). #241 segue esperando a trava.
0. 2026-12-02 (56ª): #239 no PR #241 (protegido, espera a trava). #235 (capas v2, itens 1–6 + OG) no PR `item-235-capas-v2`; falta no #235 só o cartão 9:16/mosaico (item 7). Próximos: #236, #238.
   2026-12-01 (55ª): pacotes da #128 (7312891817, 7313724077, 7326251145) → #237, #238, #239. #237 no PR `item-237-player-on`; depois #239, #235, #236, #238.
   (54ª): #231 em produção (PR #233). #232 (temas + EQ ao vivo) no PR `item-232-temas-eq`. Próximo: conferir
   a fila; sem item livre, Sprint 2026-49 item 1 (JS não usado no LCP; a fonte mono já não é pré-carregada).
1. Sprint 2026-48 concluído (todos os 5 itens). Conferir `fila`/`feedback` novas e a Caixa de entrada (#128).
2. Sem item livre: qualidade direta. LCP simulado 3,2–3,8 s vem do caminho crítico de JS
   (chunks `32zdoe…`/`37qiu…`, ~135 KB gzip, React + Next); o render do elemento já é rápido. Próximo alvo possível: JS não
   usado nesses chunks (Lighthouse "unused-javascript") ou fontes (2 WOFF, 53 KB). Medir sempre lado a lado com a
   `main` (`git worktree` em :3001), servidor recém-iniciado (`ss -ltnp`; `lsof` não acha o `next-server`), `npx lighthouse@12`
   (`CHROME_PATH=/usr/bin/google-chrome`). Números do Lighthouse no CI variam muito (Supabase fictício; DECISIONS 131).
3. 2026-11-30 (51ª): auditoria feita (4 baixos, GRANT a anon já coberto por teste); Sprint 2026-48 (#213) fechado; Sprint 2026-49 (#223) aprovado pelo Julio em 30/11 (52ª: item 3 Dependabot sem PR aberto; item 2 sem flakes nem falhas no CI das últimas 30 execuções; item 1 JS não usado do LCP segue livre). #221 fechada.

## Pendências do Julio (detalhes na issue "Sessão manual", #135)

- Testar no celular o login por código (e-mail real com a marca e o código de 6 dígitos; #120).
- Conferir logado no celular: playlists (editor, capa, Tema da semana), envio de álbum/story, Configurações, seguir.
- Marco pré-lançamento: skill `security-audit` da Cloudflare; rotacionar chaves do Supabase e do B2 expostas em conversa
  (ordem segura: nova chave na Vercel → validar upload → revogar a antiga); apagar `B2_TEMP_*` do Codespaces.

## Como o modo autônomo funciona (resumo)

- **Branches:** `[a-z0-9-]`, máx. 28 caracteres (URL da prévia `radioon-git-<branch>-juliobalsinis-projects.vercel.app`).
  Dois projetos Vercel no repo: `radioon` (oficial) e o antigo `music-web3-platform` (o gate ignora).
- **Agendamento:** `autonomo.yml` a cada 4 h (03, 07, 11, 15, 19, 23 UTC) + manual; o cron do GitHub pode atrasar ou pular.
- **Agente:** `CLAUDE_CODE_OAUTH_TOKEN` + `AGENT_GH_TOKEN` (PAT do Julio). Sem credencial do banco.
- **Gate:** travas → workflows (R1–R4) → validar → E2E na prévia → `gate-ok` → merge squash. Protegido espera `travas`.
- **Migrations** (`migracao.yml`): só SQL da allowlist (`scripts/ci/validar-sql.mjs`); GRANT/REVOKE e o resto → Ação necessária.
- **Testes sem cota:** nunca produção; mocks ou prefixo `test/`. E2E só lê páginas públicas e `/api/health`.
- **Alertas:** `scripts/notify.sh`; Painel (#6) por `scripts/painel.sh` ao fim de cada execução.

## Últimas execuções (as anteriores estão no histórico)

- 2026-12-02 (59ª) — #247 (#250), #236 (#251), #238 (#245) em produção; #248 fatia 1 (#252, migration aplicada), fatia 2 no PR.
