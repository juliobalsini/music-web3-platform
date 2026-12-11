# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261209000000_og_path` (aplicada em 11/12; `migracao` destravado).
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
- [~] **#341 Cartão player** — fatia 2 em produção (faixa e playlist, DECISIONS 150); `og_path` aplicada em 11/12. Falta: o dono abrir a faixa/playlist (gera o cartão; hoje a playlist pública ainda serve `/og.jpg`), conferir com curl UA de robô (og:image 200, image/jpeg, < 300 KB), anexar imagens na #341, depois álbum/perfil; ao concluir fechar #341 e #308.
- [x] **#351 Cadência** — PR #352 mergeado em 10/12 (529a0b5); #351 e #361 fechadas.
- [x] **#267 Stories** e **#321 Biblioteca v2** — em produção (#356, #357), fechadas.
- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatias 1–4 em produção (#360, #362, #363, #364; DECISIONS 155): `cf-placement: remote-SEA`; runner DFW: / 0,54 s, /explorar 0,53 s, perfil 0,48 s. Falta: RUM + /diagnostico (migration nova, já destravado); Cache API só com domínio próprio.
- [x] **#365 Google sem "supabase.co"** — URI conferido em 11/12; retorno próprio ligado por padrão (PR `item-365-retorno-ligado`; reverter: `GOOGLE_RETORNO_PROPRIO=0`). #365 fechada.
- [x] **#371 Encadear até o teto** — #372 mergeado (trava aprovada); #365 e #369 fechadas.
- [x] **Sprint 2026-49 item 1 (JS do caminho crítico)** — PR `sprint49-js-caminho-critico` (DECISIONS 157): sem polyfill de `Buffer` no cliente e player cheio sob demanda; e2e "nome na barra" espera o streaming (instável no CI); `/termos` −21 KB gz, `/explorar` −13, `/` −9,5. Itens 2–3 sem pendência.
- [~] **#271 Ciclo de vida** — itens 4 (#301), 5–6 (#370) e fatia 1 de 1–3 (PR `item-271-stories-24h`, DECISIONS 159: migration `20261211000000` com stories 24 h por RLS, destaques e `playlists.archived_at`; Arquivados na Minha rádio). **Falta fatia 2:** telas de Destaques e de arquivar playlist, e o E2E (item 7).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-11 (107ª) Caixa: pacote 7630082374 → #371 (feita, #372). Retorno Google ligado (#373, #365 fechada); `migracao` aplicou `og_path` (#369 fechada; Sessão manual 8–9 ✅). #271 fatia 1 no PR `item-271-stories-24h`. **Próximo:** (a) conferir que o `migracao` aplicou `20261211000000` (senão `gh workflow run migracao.yml`). (b) #271 fatia 2: Destaques (rota servidor `app/api/stories/destaques` com service_role conferindo autoria; botão "Destacar" nos Arquivados de `app/minha-radio/page.tsx`; linha "Destaques" em `app/perfil/[id]/page.tsx` lendo `story_highlights`), arquivar/republicar playlist no ⋯ (`archived_at`; filtrar `archived_at is null` nas consultas com service_role do catálogo) e E2E do item 7. (c) #354 RUM + /diagnostico (migration). (d) #341: pedir ao Julio na issue que abra uma faixa e uma playlist dele e conferir o og:image. (e) Segunda 14/12: Sprint 2026-51 a partir do `docs/PLANO.md` e fechar o #223. Sem item livre: propor itens do PLANO.md. E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright install chromium webkit`); `/api/health` falha local (sem commit), normal.
