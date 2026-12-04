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
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

00000000. 2026-12-04 (68ª): #276 item 2 iniciado no PR `item-276-opennext` (deps `@opennextjs/cloudflare` 1.20.19 + `wrangler`, `open-next.config.ts`, `wrangler.jsonc`, `allowBuilds` esbuild/workerd). `opennextjs-cloudflare build` PASSA (avisos: middleware Node `proxy.ts` e Cache Components "experimentais"). **Medição:** Worker = 3,77 MB gzip (limite grátis 3 MB); sem as 3 rotas `next/og` (`playlists/[id]/cartao`, `stories/[id]/cartao`, `tracks/[id]/og`) = 2,76 MB (passa). Opções: (a) remover/gerar offline os cartões OG; (b) plano B Netlify. Decisão do Julio pendente (informar no resumo). Faltam: workflow de deploy (PROTEGIDO), testar `wrangler dev` (proxy/auth), CPU por rota, Sessão manual (Google/Supabase origins), itens 4–7.
0000000. 2026-12-03 (67ª): Caixa 7394076939 → #276 (URGENTE: Vercel pausada até 02/01/2027; migrar p/ Cloudflare Workers).
Item 1 feito no PR `item-276-gate-sem-vercel` (PROTEGIDO, aguarda trava): gate roda E2E no app compilado em todo PR, sem prévia;
`vercel-ignore.sh` pula todas as prévias. **Faltam #276:** itens 2–7 (`@opennextjs/cloudflare`, deploy por wrangler na `main`,
medir CPU ≤10 ms por rota, secrets/Sessão manual, URL workers.dev, remover vercel.json). Autonomo.yml ainda cita Vercel
(deploy de produção/rollback): ajustar junto da migração. Lighthouse/screenshots do gate: conferir se ainda apontam à prévia.

00000. 2026-12-03 (66ª): Caixa 7379652326 → #273 (urgente: playlists 404/editor sobre o template/capa 15 MB/chip Explorar) e #274 (perfil do artista com topo de foto + Sobre, migration aditiva). #273 item 4 feito no PR #275 (cartão "+ Crie sua playlist" em Gêneros; bloco do hub removido). **Faltam #273:** item 1 (404 não reproduzido por leitura: `obterPlaylist` devolve null em qualquer exceção → `notFound()`; `mine` depende de `auth.getUser()` não anônimo; reproduzir com E2E logado e distinguir erro de "não existe"), item 2 (editor sobre o template em `components/editor-playlist.tsx`), item 3 (`app/api/playlists/[id]/capa/route.ts` limite 2 MB; MAX_CAPA_ORIGINAL 15 MB no cliente). Depois #274, #266, #271. #267: itens 1–3 em produção; item 4 (prints) pendente, não fechada.
0000. 2026-12-03 (65ª): #267 item 3 feito no PR `item-267-editor-instagram` (ícones flutuantes à direita, X, pílula "Seu story", filtros sob ícone, texto com fundo escuro; E2E ajustado, não rodado local: sem navegador). Falta #267 item 4 (prints no resumo, após o gate); depois #266 e **#271** (ciclo de vida: stories 24 h, arquivo, destaques, apagar lógico, rodízios; precisa de migrations aditivas; fatiar).
000. 2026-12-03 (64ª): #267 item 1 feito no PR `item-267-cards-stories` (modo `autor` em `LinhaStories`: perfil e Meus stories da Rádio usam o card do Explorar; E2E radio.spec ajustado). Faltam #267 item 3 (editor Instagram) e 4 (prints); depois #266.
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

- 2026-12-02 (61ª) — #249 fatias 2–3 (#260, #262), #258 (#261) em produção; #249 fatia 4 no PR.

- 2026-12-02 (60ª) — #239 (#255), #254 (#257) em produção; #258 criada da #128; #249 fatia 1 no PR.
- 2026-12-02 (59ª) — #247 (#250), #236 (#251), #238 (#245) em produção; #248 fatia 1 (#252, migration aplicada), fatia 2 no PR.
