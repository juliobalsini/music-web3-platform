# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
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
- [x] **#323 Identidade do artista** — em produção (#336).
- [x] **#337 Editor de playlist v2** — em produção (#339); #273, #320 e #326 fechadas; PR #297 fechado.
- [x] **#338 Playlists em vitrine** — itens 1–4 em produção (#340, #344, #345); perfil já mostra playlists públicas em carrossel com capa; sem e2e antigo a ajustar.
- [~] **#341 Cartão player** — fatia 2 (PR `item-341-cartao-conteudo`): faixa e playlist (DECISIONS 150). **Bloqueada:** `og_path` não aplicada (Sessão manual item 8). Falta: conferir em produção (dono abre a faixa/playlist → `og_path` preenchido; curl com UA de robô: og:image 200, image/jpeg, < 300 KB), anexar imagens na #341, depois álbum/perfil; ao concluir fechar #341 e #308.
- [x] **#351 Cadência** — PR #352 mergeado em 10/12 (529a0b5); #351 e #361 fechadas.
- [x] **#267 Stories** e **#321 Biblioteca v2** — em produção (#356, #357), fechadas.
- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatias 1–4 em produção (#360, #362, #363, #364; DECISIONS 155): `cf-placement: remote-SEA`; runner DFW: / 0,54 s, /explorar 0,53 s, perfil 0,48 s. Falta: RUM + /diagnostico (migration, item 8); Cache API só com domínio próprio.
- [~] **#365 Google sem "supabase.co"** — PR `item-365-google-retorno` (DECISIONS 156): retorno OIDC `form_post` em `/auth/google/retorno`, **desligado** (`RETORNO_PROPRIO_POR_PADRAO`) até o Julio cadastrar o URI (Sessão manual item 9).
- [x] **Sprint 2026-49 item 1 (JS do caminho crítico)** — PR `sprint49-js-caminho-critico` (DECISIONS 157): sem polyfill de `Buffer` no cliente e player cheio sob demanda; e2e "nome na barra" espera o streaming (instável no CI); `/termos` −21 KB gz, `/explorar` −13, `/` −9,5. Itens 2–3 sem pendência.
- [~] **#271 Ciclo de vida** — itens 4 (#301), 5 e 6 (PR `item-271-rodizio`, DECISIONS 158: bios sorteadas por visita; hub com Recém-publicadas 72 h e "Da comunidade" com 30% para pouca audiência). **Faltam 1–3 e 7** (stories 24 h, Arquivo, Destaques, E2E): precisam de migration (Sessão manual item 8).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-11 (106ª) Caixa vazia. Google ainda com `redirect_uri_mismatch` (item 9) e `migracao` ainda recusada (item 8, rodada 48768799422: `20261207000000_limpar_rascunhos_vazios.sql` fora da allowlist). #271 itens 5–6 feitos (DECISIONS 158). **Próximo:** (a) conferir o URI do Google: `curl -sL -o /tmp/g.html "https://accounts.google.com/o/oauth2/v2/auth?client_id=318097498976-n9tsh74pgmoehua22h6r6d3lu7aps2mq.apps.googleusercontent.com&response_type=id_token&scope=openid&nonce=a&response_mode=form_post&redirect_uri=https%3A%2F%2Fradioon.radioon.workers.dev%2Fauth%2Fgoogle%2Fretorno"; grep -c redirect_uri_mismatch /tmp/g.html` → 0 = `RETORNO_PROPRIO_POR_PADRAO = true` em `lib/auth/google-retorno.ts` (+ `tests/login-google-retorno.test.ts`), PR, testar e fechar #365. (b) `gh workflow run migracao.yml`: se passar, seguir #341 (og_path), #354 (RUM) e #271 itens 1–3 (nova migration aditiva: `stories.archived_at`, `playlists.archived_at`, tabela de destaques; `ATIVO_MS` 7 d → 24 h em `lib/stories/rules.ts`). (c) Segunda 14/12: abrir o Sprint 2026-51 a partir do `docs/PLANO.md` e fechar o #223. Sem item livre: propor itens do PLANO.md. E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright install chromium webkit`); `/api/health` falha local (sem commit), normal.
