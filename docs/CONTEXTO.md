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
- [x] **#239 Caixa de entrada sem perda** — PR #255 (1 commit, trava aprovada) em produção; pacote 7351117557 → #258.
- [x] **#254 Código sem digitar** — PR #257 em produção. Falta o Julio colar o HTML no Supabase (item 7 da Sessão manual #135).
- [x] **#248 Story de bio com interações** — fatias 1 (#252) e 2 (#253) em produção.
- [x] **#249 Editor visual de story** — fatias 1 (#259), 2 (#260 foto + filtros), 3 (#262 música) em produção; fatia 4
  (selos da marca + compartilhar; formulário simples removido; DECISIONS 141) no PR `item-249-selos`. Vídeo pós-beta.
- [x] **#258 Voltar faixa** — #261 em produção, issue fechada (DECISIONS 139; junto: foto do editor em canvas p/ os 2 alertas do CodeQL do #260).
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

0000. 2026-12-03 (65ª): #267 item 3 feito no PR `item-267-editor-instagram` (ícones flutuantes à direita, X, pílula "Seu story", filtros sob ícone, texto com fundo escuro; E2E ajustado, não rodado local: sem navegador). Falta #267 item 4 (prints no resumo, após o gate); depois #266 e **#271** (ciclo de vida: stories 24 h, arquivo, destaques, apagar lógico, rodízios; precisa de migrations aditivas; fatiar).
000. 2026-12-03 (64ª): #267 item 1 feito no PR `item-267-cards-stories` (modo `autor` em `LinhaStories`: perfil e Meus stories da Rádio usam o card do Explorar; E2E radio.spec ajustado). Faltam #267 item 3 (editor Instagram) e 4 (prints); depois #266.
00. 2026-12-02 (63ª): Caixa 7360578925 → #266 (WhatsApp/OG) e 7360834419 → #267 (urgente, stories). #267 item 2 feito no PR `item-267-conhecer-artista` ("Conhecer artista" no story de bio: música passa ao mini player na posição atual e abre o perfil). **Faltam na #267:** item 1 (card vertical do Explorar em Home/Rádio/perfil/Explorar; ver `components/faixa-stories.tsx`), item 3 (editor estilo Instagram em `components/editor-story/editor.tsx`, 914 linhas: ícones brancos à direita, X, pílula "Seu story", lixeira ao arrastar, texto com fundo escuro) e item 4 (E2E/prints); não fechar a #267. Depois, #266. Investigar também o bug do "Ouvir" antigo (era link /faixa/id pausando o áudio do story).
0a. 2026-12-02 (62ª): #264 (urgente; Caixa 7360513132) no PR #265: sem "Colar código", e-mails alinhados, botão Google sem FedCM (DECISIONS 142). Ao mergear: comentar na #264, remover `fila`, fechar. #249 fatia 4 já em produção (#263): fechar a #249 se aberta.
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
