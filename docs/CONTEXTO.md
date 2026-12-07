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
- [~] **#337 Editor de playlist v2** (urgente) — PR `item-337-editor-v2`; ao entrar, fechar #337, #273 e o PR #297.
- [ ] **#338 Playlists em vitrine** (Explorar, Rádio, story automático, lista com capinha).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

0000000000000. 2026-12-07 (91ª) Caixa 7491197721 → #337 (urgente) e #338; #326 fechada (Julio confirmou). PR `item-337-editor-v2`: `components/editor-playlist.tsx` reescrito (uma coluna, gaveta com abas `faixasDaAba`, +/✓, contador, Desfazer, rodapé fixo com progresso/Publicar; desktop painel à direita); `hub.tema.faixas` em `lib/radio/queries.ts`; capa grande na página pública (refaz #297); demo vazia …0702 (DECISIONS 148). Próximo: #338 (Explorar `app/explorar`, Rádio `components/secoes-radio.tsx`, story automático ao publicar em `app/playlist/actions.ts` `publicar`, lista com capinha na Biblioteca/perfil), depois #322, #321, #308 item 3.
0000000000000. 2026-12-07 (90ª) Bump do #316 sem o Next mergeado (#335; validado com `opennextjs-cloudflare build` + `wrangler dev` local; deploy verde, `/api/health` 200). PR `item-323-identidade` (#323): migration aditiva `20261207020000_perfil_identidade` (moods, `soa_como`, `ouca_primeiro`), `lib/perfil/identidade.ts`, `components/identidade-artista.tsx` e `ouca-primeiro.tsx`; edição na aba Artista (`perfil-identidades.tsx`); ordem nova do painel Artista em `app/perfil/[id]/page.tsx` (DECISIONS 147). Migration espera a trava do Julio (como #324). Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito), #321 (Biblioteca v2), #308 item 3 (og:image no B2). #326/#273 esperam confirmação do Julio no celular.
0000000000000. 2026-12-07 (89ª) #332 (urgente, criada do pacote 7485880349 da #128) em produção pelo PR #333 e fechada: `BotaoGoogle` é botão nosso (logo `public/brand/google-g.svg`, prop `rotulo`), sem `renderButton` nem `use_fedcm_for_button`; no toque `prompt()` com FedCM; sem gaveta (`promptFalhou`) ou 2º toque sem resposta → OAuth `select_account` (DECISIONS 146). Se o Julio reabrir, pedir print do /diagnostico. PR `item-308-perfil`: botão "Compartilhar perfil" ao lado de Seguir (`app/perfil/[id]/page.tsx`) + E2E. Falta #308: og:image pré-gerada no B2 (item 3) e smoke pós-deploy. Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323 (perfil do artista: identidade visual). Bump do #316 sem `next`/`eslint-config-next` ainda pendente.
0000000000000. 2026-12-07 (88ª) **Rollback**: Dependabot #316 (Next 16.4.6→16.5.0 + 7 pacotes) derrubou o Worker (`/api/health` 500 em 3 deploys); revertido no #330, deploy redisparado verde (run 47837237891). `tests/versao-next.test.ts` reprova Next 16.5.0 (DECISIONS 145). Refazer o bump sem o `next`/`eslint-config-next` (aws-sdk, supabase-js, lucide, pglite, playwright) num PR próprio e validar o deploy; Next 16.5.x só após `opennextjs-cloudflare build` + `wrangler dev` locais. #319 (#274 fatia 1) foi aprovado e está em produção. #324 rebaseado de novo sobre a `main` (espera trava). Próximo livre: #308 botão no perfil (`app/perfil/[id]/page.tsx`, usar `components/botao-compartilhar.tsx`), depois #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323.
0000000000000. 2026-12-07 (87ª) PR `item-308-painel-telas`: #308 item 1: `components/botao-compartilhar.tsx` (abre `PainelCompartilharAlvo`, Esc fecha) na faixa, no álbum e no Player On (`cartao-no-ar.tsx`, link `?de=radio`); X no painel (`linksRedes().x`); `cartaoUrl` opcional (sem ele some Instagram/Baixar cartão). Falta #308: botão no perfil (depois do #319, mesmo arquivo), og:image pré-gerada no B2 (item 3), smoke pós-deploy. Rebaseados nesta execução (sem o CONTEXTO deles): #324 (#320, migration `20261207000000`) e #319 (#274, migration renomeada `20261207010000`); ambos esperam a trava do Julio; quando um entrar, rebasear o outro (ambos tocam `app/minha-radio/page.tsx`). Dependabot #316 mergeado. #326 espera confirmação do Julio (causa PGRST201 corrigida no #328).
