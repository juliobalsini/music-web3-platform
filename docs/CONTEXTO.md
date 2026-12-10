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
- [~] **#351 Cadência** — PR #352 (protegido) rebaseado em 10/12 após conflito no merge; aguarda a trava de novo.
- [x] **#267 Stories** e **#321 Biblioteca v2** — em produção (#356, #357), fechadas.
- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatia 1 (PR `item-354-play-instantaneo`; DECISIONS 153): Smart Placement, preconnect ao proxy, próxima faixa preparada aos 70%. Falta: medir depois (`bash` com curl, base ~1,2 s total em IAD), RUM + /diagnostico (migration, travada pelo item 8), consultas em paralelo (meta ≤ 2 idas por página), Server-Timing; Cache API só com domínio próprio.
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

0000000000000. 2026-12-10 (100ª) Dependabot #269 (cross-spawn, minor) mergeado. #274 fatia 3 (PR `item-274-topo-rolagem`): `components/topo-artista.tsx` (nome na barra por IntersectionObserver; CSS `.topo-artista`/`.nome-na-barra` no fim de `app/globals.css`), `lib/perfil/ouvintes.ts` + `ouvintes-queries.ts` (teste `tests/perfil-ouvintes.test.ts`), linha "· N ouvintes no mês" ao lado dos seguidores; E2E nos 3 temas em `perfil-publico-mobile-visual.spec.ts`. #274 fechada. #354 fatia 1 (PR `item-354-play-instantaneo`): `wrangler.jsonc` placement smart, preconnect em `app/layout.tsx`, `lib/player/preparar.ts` (+ teste) usado no `onTimeUpdate` de `components/player-provider.tsx`. **Próximo:** medir de novo (`curl -w %{time_total}` em `/`, `/explorar`, perfil; mediana de 7) e comentar na #354; depois #354 item 4 (consultas em paralelo: `lib/radio/queries.ts`, `app/perfil/[id]/page.tsx` tem 2 etapas de `Promise.all`) e Server-Timing; #271 (stories, migrations aditivas) espera o item 8 da Sessão manual. #341 segue bloqueada pela Sessão manual item 8 (`gh workflow run migracao.yml` quando liberar); #351 (PR #352) espera a trava. E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000`; matar o servidor pelo PID de `ss -ltnp`.
0000000000000. 2026-12-09 (98ª) #322 já fechada. #351: PR #352 espera a trava. #341 fatia 2 (PR `item-341-cartao-conteudo`): migration `20261209000000_og_path.sql` (tracks/playlists.og_path), `lib/compartilhar/og.ts` (chave/impressão; teste `tests/compartilhar-og.test.ts`), `og-servidor.ts` (`conteudoOg`, `imagemOg`), `app/api/og/route.ts` (POST dados/URL assinada, PUT confirma), `lib/compartilhar/rasterizar.ts` + `components/cartao-og-dono.tsx` (montado no `MenuDono` da faixa e na playlist do dono), painel de compartilhar com `cartao` (JPEG local). Próximo: após o deploy, abrir como dono uma faixa e uma playlist reais (ou pedir no resumo), conferir `og_path` e o smoke com UA de robô; depois álbum (`app/album/[id]`) e perfil (`app/perfil/[id]`, foto), e #321 (Biblioteca v2).
