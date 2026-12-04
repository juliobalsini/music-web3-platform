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
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

000000. 2026-12-04 (74ª) #279: consumo sem convites (Explorar sem chip, hub sem banner/Monte sua playlist, convite do visitante com benefícios de ouvinte, Rádio vazia sem Enviar). Regra no CLAUDE.md (fora de TRAVAS) e design-system.md. #273: remover do plano o chip no Explorar (já removido; "+ Crie sua playlist" NÃO volta). Sem screenshots. Depois: #273 itens 2–3.
00000. 2026-12-04 (74ª): Caixa 7419575127 → #300 (urgente; item 4 da #271). PR `item-300-apagado-some`: RLS restritiva + filtros service_role já cobriam as listas; removida a lista "Apagados" de Meus envios, confirmação "Isso não pode ser desfeito.", Desfazer 8 s (`SEGUNDOS_DESFAZER`), cache invalidado ao apagar story/playlist. E2E de apagar não feito (precisa de banco real). Depois: #279 (urgente), depois #273 itens 2–3.
0000. 2026-12-04 (73ª): Caixa 7419315105 → #298 (urgente). PR `item-298-audio-estalos`: grafo Web Audio só com EQ ativo/reforço (`montarGrafo` em eq.ts), `latencyHint: "playback"`, limitador suave (-1,5 dB, 10 ms/250 ms, knee 2); reforço já era ≤ +6 dB. Item 4 (ffmpeg astats numa faixa real) NÃO feito: sem acesso ao proxy aqui; fazer num workflow. Julio confirmar no Android. Depois: #273 itens 2–3.
000. 2026-12-04 (72ª): Caixa 7415665492 → #295 (urgente). PR `item-295-ambiente-worker`: `ehProducao()` lê o literal `process.env.NODE_ENV` e ausência = produção; `APP_ENV=production` em `vars` do wrangler.jsonc. Não rodei `wrangler dev` local: validar pelo deploy-cloudflare (verificação demo/áudio) e comentar na #293/#295. Depois: #273 itens 2–3.
00. 2026-12-04 (71ª): Caixa 7414607304 → #293 (urgente). PR `item-293-ambiente` (PROTEGIDO, trava pedida): `lib/ambiente.ts` `ehProducao()` (padrão seguro; `APP_ENV=production` no deploy-cloudflare, `test` no gate/ci/playwright), gate dispara worker-deploy por paths, verificação sem demo + play real. `worker-deploy` disparado à mão (CORS). Depois: #273 itens 2–3.
0. 2026-12-04 (70ª): #273 item 1: `obterPlaylist` engolia sinais do Next (cookies dinâmicos, `cacheComponents`) no `catch` → null → 404; agora `unstable_rethrow` (PR `item-273-playlist-404`, causa provável, sem banco para reproduzir; Julio confirmar no celular). Restam itens 2–3 da #273.
0b. (69ª e anteriores: ver `docs/historico/CONTEXTO-2026-12.md`.)
1. Sprint 2026-48 concluído (todos os 5 itens). Conferir `fila`/`feedback` novas e a Caixa de entrada (#128).
2. Sem item livre: qualidade direta. LCP simulado 3,2–3,8 s vem do caminho crítico de JS
   (chunks `32zdoe…`/`37qiu…`, ~135 KB gzip, React + Next); o render do elemento já é rápido. Próximo alvo possível: JS não
   usado nesses chunks (Lighthouse "unused-javascript") ou fontes (2 WOFF, 53 KB). Medir sempre lado a lado com a
   `main` (`git worktree` em :3001), servidor recém-iniciado (`ss -ltnp`; `lsof` não acha o `next-server`), `npx lighthouse@12`
   (`CHROME_PATH=/usr/bin/google-chrome`). Números do Lighthouse no CI variam muito (Supabase fictício; DECISIONS 131).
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

- 2026-12-04 (69ª) — #288 criada da #128 (PR #290 aguarda trava); #287 (#289) em produção no Cloudflare; #284/#285 fechadas.
- 2026-12-02 (61ª) — #249 fatias 2–3 (#260, #262), #258 (#261) em produção; #249 fatia 4 no PR.

- 2026-12-02 (60ª) — #239 (#255), #254 (#257) em produção; #258 criada da #128; #249 fatia 1 no PR.
- 2026-12-02 (59ª) — #247 (#250), #236 (#251), #238 (#245) em produção; #248 fatia 1 (#252, migration aplicada), fatia 2 no PR.
