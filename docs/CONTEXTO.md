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
- [~] **#338 Playlists em vitrine** — fatia 1 (Explorar + Rádio) no PR `item-338-vitrine`; faltam itens 3 (story automático) e 4 (lista com capinha).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

0000000000000. 2026-12-07 (92ª) Caixa 7491463232 → #341 (urgente, cartão player; executa o item 3 da #308). PR `item-341-cartao-player` (fatia 1): `lib/compartilhar/cartao.ts` (SVG por tipo faixa/playlist/álbum/perfil/marca, textos cortados; testes), `scripts/gerar-og-marca.mjs` (sharp devDependency) gera `public/og.jpg` (19 KB, sem domínio; `/og.png` redireciona), meta og/twitter em faixa/story/playlist (playlist não pública também devolve og:title/og:image). Próximo (#341 fatia 2): rasterizar o cartão por conteúdo (canvas no navegador ao publicar/editar capa + upload ao B2 em `og/`, ou script no Actions p/ os antigos), servir via proxy de áudio com `?v=`, apontar `metaCompartilhavel` para a URL por conteúdo, smoke pós-deploy com User-Agent de robô e anexar imagens na #341; ao concluir fechar #308. Depois #338 itens 3–4, #322, #321. #267 (item 4, prints) e #276 (resta vercel.json/autonomo, protegido) seguem abertas.
0000000000000. 2026-12-07 (91ª, cont.) #337 em produção (#339). PR `item-338-vitrine` (#338 itens 1–2): `lib/playlists/vitrine.ts` (`quemFaz`, `playlistsEmDestaque`), `components/vitrine-playlists.tsx` (`CarrosselPlaylists`, `QuemFaz` com `fotosDePerfis`), Explorar sem Artistas/Playlisters em alta/lista Playlists, Rádio com "Playlists em destaque" após as abas; `PlaylistSemana` ganhou `mosaico`, `capaPropria` (lê `cover_path`), `createdAt` (DECISIONS 149). Próximo: #338 item 3 (story "Nova playlist" ao publicar: `app/playlist/actions.ts` `publicar` + rodízio como o story de bio em `lib/stories/bio-queries.ts`; respeitar #271) e item 4 (lista com capinha 56 px na Biblioteca `app/biblioteca` e no perfil, chips Todas/Publicadas/Rascunhos); depois #322, #321, #308 item 3.
0000000000000. 2026-12-07 (91ª) Caixa 7491197721 → #337 (urgente) e #338; #326 fechada (Julio confirmou). PR `item-337-editor-v2`: `components/editor-playlist.tsx` reescrito (uma coluna, gaveta com abas `faixasDaAba`, +/✓, contador, Desfazer, rodapé fixo com progresso/Publicar; desktop painel à direita); `hub.tema.faixas` em `lib/radio/queries.ts`; capa grande na página pública (refaz #297); demo vazia …0702 (DECISIONS 148). Próximo: #338 (Explorar `app/explorar`, Rádio `components/secoes-radio.tsx`, story automático ao publicar em `app/playlist/actions.ts` `publicar`, lista com capinha na Biblioteca/perfil), depois #322, #321, #308 item 3.
0000000000000. 2026-12-07 (90ª) Bump do #316 sem o Next mergeado (#335; validado com `opennextjs-cloudflare build` + `wrangler dev` local; deploy verde, `/api/health` 200). PR `item-323-identidade` (#323): migration aditiva `20261207020000_perfil_identidade` (moods, `soa_como`, `ouca_primeiro`), `lib/perfil/identidade.ts`, `components/identidade-artista.tsx` e `ouca-primeiro.tsx`; edição na aba Artista (`perfil-identidades.tsx`); ordem nova do painel Artista em `app/perfil/[id]/page.tsx` (DECISIONS 147). Migration espera a trava do Julio (como #324). Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito), #321 (Biblioteca v2), #308 item 3 (og:image no B2). #326/#273 esperam confirmação do Julio no celular.
0000000000000. 2026-12-07 (89ª) #332 (urgente, criada do pacote 7485880349 da #128) em produção pelo PR #333 e fechada: `BotaoGoogle` é botão nosso (logo `public/brand/google-g.svg`, prop `rotulo`), sem `renderButton` nem `use_fedcm_for_button`; no toque `prompt()` com FedCM; sem gaveta (`promptFalhou`) ou 2º toque sem resposta → OAuth `select_account` (DECISIONS 146). Se o Julio reabrir, pedir print do /diagnostico. PR `item-308-perfil`: botão "Compartilhar perfil" ao lado de Seguir (`app/perfil/[id]/page.tsx`) + E2E. Falta #308: og:image pré-gerada no B2 (item 3) e smoke pós-deploy. Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323 (perfil do artista: identidade visual). Bump do #316 sem `next`/`eslint-config-next` ainda pendente.
0000000000000. 2026-12-07 (88ª) **Rollback**: Dependabot #316 (Next 16.4.6→16.5.0 + 7 pacotes) derrubou o Worker (`/api/health` 500 em 3 deploys); revertido no #330, deploy redisparado verde (run 47837237891). `tests/versao-next.test.ts` reprova Next 16.5.0 (DECISIONS 145). Refazer o bump sem o `next`/`eslint-config-next` (aws-sdk, supabase-js, lucide, pglite, playwright) num PR próprio e validar o deploy; Next 16.5.x só após `opennextjs-cloudflare build` + `wrangler dev` locais. #319 (#274 fatia 1) foi aprovado e está em produção. #324 rebaseado de novo sobre a `main` (espera trava). Próximo livre: #308 botão no perfil (`app/perfil/[id]/page.tsx`, usar `components/botao-compartilhar.tsx`), depois #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323.
