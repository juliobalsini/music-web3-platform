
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


## Itens concluídos movidos do CONTEXTO (2026-12-03)
- [x] **#231 Perfil com identidades** — PR #233 mergeado (DECISIONS 134; E2E logado por cookie `radioon_demo_perfil`).
- [x] **#232 Temas + equalizador ao vivo** — PR #234 mergeado (DECISIONS 135).
- [x] **#237 Player On** (#240), **#235 Capas v2** (#243), **#247 capas com ícones** (#250) — em produção.
- [x] **#236 Trilhos** (#244, #251) e **#238 Topo/fundo único** (#245) — em produção; issues fechadas.
- [x] **#239 Caixa de entrada sem perda** — PR #255 (1 commit, trava aprovada) em produção; pacote 7351117557 → #258.
- [x] **#254 Código sem digitar** — PR #257 em produção. Falta o Julio colar o HTML no Supabase (item 7 da Sessão manual #135).
- [x] **#248 Story de bio com interações** — fatias 1 (#252) e 2 (#253) em produção.
- [x] **#249 Editor visual de story** — fatias 1 (#259), 2 (#260 foto + filtros), 3 (#262 música) em produção; fatia 4
- [x] **#258 Voltar faixa** — #261 em produção, issue fechada (DECISIONS 139; junto: foto do editor em canvas p/ os 2 alertas do CodeQL do #260).


## Movido de CONTEXTO.md em 2026-12-03

00. 2026-12-02 (63ª): Caixa 7360578925 → #266 (WhatsApp/OG) e 7360834419 → #267 (urgente, stories). #267 item 2 feito no PR `item-267-conhecer-artista` ("Conhecer artista" no story de bio: música passa ao mini player na posição atual e abre o perfil). **Faltam na #267:** item 1 (card vertical do Explorar em Home/Rádio/perfil/Explorar; ver `components/faixa-stories.tsx`), item 3 (editor estilo Instagram em `components/editor-story/editor.tsx`, 914 linhas: ícones brancos à direita, X, pílula "Seu story", lixeira ao arrastar, texto com fundo escuro) e item 4 (E2E/prints); não fechar a #267. Depois, #266. Investigar também o bug do "Ouvir" antigo (era link /faixa/id pausando o áudio do story).
0a. 2026-12-02 (62ª): #264 (urgente; Caixa 7360513132) no PR #265: sem "Colar código", e-mails alinhados, botão Google sem FedCM (DECISIONS 142). Ao mergear: comentar na #264, remover `fila`, fechar. #249 fatia 4 já em produção (#263): fechar a #249 se aberta.

## Movido em 2026-12-04 (68ª)
00000. 2026-12-03 (66ª): Caixa 7379652326 → #273 (urgente: playlists 404/editor sobre o template/capa 15 MB/chip Explorar) e #274 (perfil do artista com topo de foto + Sobre, migration aditiva). #273 item 4 feito no PR #275 (cartão "+ Crie sua playlist" em Gêneros; bloco do hub removido). **Faltam #273:** item 1 (404 não reproduzido por leitura: `obterPlaylist` devolve null em qualquer exceção → `notFound()`; `mine` depende de `auth.getUser()` não anônimo; reproduzir com E2E logado e distinguir erro de "não existe"), item 2 (editor sobre o template em `components/editor-playlist.tsx`), item 3 (`app/api/playlists/[id]/capa/route.ts` limite 2 MB; MAX_CAPA_ORIGINAL 15 MB no cliente). Depois #274, #266, #271. #267: itens 1–3 em produção; item 4 (prints) pendente, não fechada.
0000. 2026-12-03 (65ª): #267 item 3 feito no PR `item-267-editor-instagram` (ícones flutuantes à direita, X, pílula "Seu story", filtros sob ícone, texto com fundo escuro; E2E ajustado, não rodado local: sem navegador). Falta #267 item 4 (prints no resumo, após o gate); depois #266 e **#271** (ciclo de vida: stories 24 h, arquivo, destaques, apagar lógico, rodízios; precisa de migrations aditivas; fatiar).
000. 2026-12-03 (64ª): #267 item 1 feito no PR `item-267-cards-stories` (modo `autor` em `LinhaStories`: perfil e Meus stories da Rádio usam o card do Explorar; E2E radio.spec ajustado). Faltam #267 item 3 (editor Instagram) e 4 (prints); depois #266.

## Movido do Próximo passo (73ª)

0b. 2026-12-04 (69ª): **App no ar no Cloudflare** (https://radioon.radioon.workers.dev): #287 (PR #289; causa =
`cacheComponents` no OpenNext; DECISIONS 143), deploy sozinho após merge (#285) e rotas 200; #284/#285/#287 fechadas.
Caixa 7412789568 → #288: PR #290 (autonomo.yml, PROTEGIDO, **trava pedida** na #288). **Próximo:** (a) #273 item 1
(404 ao criar playlist: `criarRascunho` → `/playlist/[id]`, `obterPlaylist` → `mine` falso → `notFound()`; reproduzir com
E2E/demo, sem banco real) e itens 2–3 (editor sobre o template, capa 15 MB); (b) #276 restos: CPU por rota (sem CF token
no agente: medir pelo deploy-cloudflare ou Workers Analytics), remover `vercel.json`, Vercel no autonomo.yml (PR semanal);
catálogo sem cache persistente no Worker (OpenNext sem incrementalCache; avaliar KV grátis). #267 só falta prints no resumo.


000. 2026-12-04 (72ª): Caixa 7415665492 → #295 (urgente). PR `item-295-ambiente-worker`: `ehProducao()` lê o literal `process.env.NODE_ENV` e ausência = produção; `APP_ENV=production` em `vars` do wrangler.jsonc. Não rodei `wrangler dev` local: validar pelo deploy-cloudflare (verificação demo/áudio) e comentar na #293/#295. Depois: #273 itens 2–3.
00. 2026-12-04 (71ª): Caixa 7414607304 → #293 (urgente). PR `item-293-ambiente` (PROTEGIDO, trava pedida): `lib/ambiente.ts` `ehProducao()` (padrão seguro; `APP_ENV=production` no deploy-cloudflare, `test` no gate/ci/playwright), gate dispara worker-deploy por paths, verificação sem demo + play real. `worker-deploy` disparado à mão (CORS). Depois: #273 itens 2–3.
0. 2026-12-04 (70ª): #273 item 1: `obterPlaylist` engolia sinais do Next (cookies dinâmicos, `cacheComponents`) no `catch` → null → 404; agora `unstable_rethrow` (PR `item-273-playlist-404`, causa provável, sem banco para reproduzir; Julio confirmar no celular). Restam itens 2–3 da #273.

00000. 2026-12-04 (74ª): Caixa 7419575127 → #300 (urgente; item 4 da #271). PR `item-300-apagado-some`: RLS restritiva + filtros service_role já cobriam as listas; removida a lista "Apagados" de Meus envios, confirmação "Isso não pode ser desfeito.", Desfazer 8 s (`SEGUNDOS_DESFAZER`), cache invalidado ao apagar story/playlist. E2E de apagar não feito (precisa de banco real). Depois: #279 (urgente), depois #273 itens 2–3.
0000. 2026-12-04 (73ª): Caixa 7419315105 → #298 (urgente). PR `item-298-audio-estalos`: grafo Web Audio só com EQ ativo/reforço (`montarGrafo` em eq.ts), `latencyHint: "playback"`, limitador suave (-1,5 dB, 10 ms/250 ms, knee 2); reforço já era ≤ +6 dB. Item 4 (ffmpeg astats numa faixa real) NÃO feito: sem acesso ao proxy aqui; fazer num workflow. Julio confirmar no Android. Depois: #273 itens 2–3.

000000. 2026-12-04 (74ª) #279: consumo sem convites (Explorar sem chip, hub sem banner/Monte sua playlist, convite do visitante com benefícios de ouvinte, Rádio vazia sem Enviar). Regra no CLAUDE.md (fora de TRAVAS) e design-system.md. #273: remover do plano o chip no Explorar (já removido; "+ Crie sua playlist" NÃO volta). Sem screenshots. Depois: #273 itens 2–3.

000000. 2026-12-04 (75ª): Caixa 7420019709 → #303 (temas). PR `item-303-temas`: Original = preto #0b0b0d/#16161a, Grafite #1f2024/#2a2b30, Azul On = marinho #00112a/#062244 (globals.css, COR_BARRA, FUNDOS do story, manifest, testes). Sem screenshots/axe nos 3 temas aqui (CI roda o axe; prints no E2E `09-tema-*`). #273: item 1 (#292) e capa 15 MB já existiam; falta só o item 2 (editor sobre o template, grande: fatiar) — próximo. Depois #267 item 4 (prints), #276 (CPU por rota, remover Vercel no PR semanal), #274, #266, #271.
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


## Próximo passo (arquivado em 2026-12-07)

000000000000. 2026-12-06 (81ª) PR `item-308-painel-player`: #308 fatia 1: Player cheio abre `PainelCompartilharAlvo` (link `/faixa/<id>?de=radio`, texto "Tocando agora na radioOn: título — artista", sem arquivo); Instagram copia o link. Falta #308: og:image pré-gerada no B2 (item 3), play em destaque com `?de=radio`, meta tags, testes/E2E. #267 só espera prints (login), #273 E2E precisa de conta de teste.
00000000000. 2026-12-05 (80ª) PR `item-309-login-hint`: `login_hint` (último e-mail Google do aparelho, lido do token em `localStorage`) no fallback por redirect (`CampoDicaGoogle`). Detecção de WebView já existia (`navegadorInterno`). #273 fatia 2: arraste por toque das sugestões descartado (no celular as sugestões ficam em painel; o + cobre); falta só E2E criar→adicionar→publicar (precisa de conta de teste). Causa do fallback no workers.dev não diagnosticável no runner (origem já está em `GOOGLE_ORIGENS_PADRAO`; conferir a origem no Google Cloud). Falta #309: `exigirConta` único e E2E de Seguir/avatar. Depois: #267 (prints), #276, #308, #274, #271.
0000000000. 2026-12-05 (79ª) PR `item-309-aviso-pontos`: aviso "Entre para guardar seus pontos" no mini player (visitante, 1x/sessão, 6 s; evento `radioon:pontos` disparado pelo heartbeat quando `points>0`). `pedirLogin` já é o helper único de exigirConta. Falta na #309: login_hint, causa do fallback no workers.dev, detecção de WebView, E2E (visitante sem prompt, Seguir abre painel, avatar). Depois: #267, #273 fatia 2, #276, #308, #274, #271.
000000000. 2026-12-05 (78ª) Caixa 7425419696 → #308 (compartilhar v2; substitui #266) e 7425484388 → #309 (login sem interrupção). PR `item-309-login`: sem One Tap automático (removido `OneTapGoogle`/`podeMostrarOneTap`), `prompt=select_account` no fallback por redirect, avatar no botão do menu logado (aria-label "Menu da conta"). Falta na #309: `exigirConta` único, aviso de pontos do visitante, login_hint, causa do fallback no workers.dev, E2E de avatar/Seguir. Fila: #309 (resto), #267 (prints, depende de login), #273 fatia 2, #276, #308, #274, #271.
00000000. 2026-12-04 (77ª) Caixa 7425368653 → #306 (404 ao criar playlist no Worker). PR `item-306-criar-playlist`: `criarRascunho` devolve `{ok,id}` (sem `redirect` de action) e `NovaPlaylist` navega por `router.push`; `obterPlaylist` registra o motivo do null. Hipótese (não reproduzida: runner sem service role/conta de teste): o redirect de server action renderiza o destino dentro da resposta da action e falha no OpenNext. Falta (protegido, vai ao PR semanal): passo de smoke pós-deploy em `deploy-cloudflare` com conta de teste (itens 1, 4, 5 da #306). Conferir `wrangler tail` após o deploy.
0000000. 2026-12-04 (76ª) #273 item 2 (fatia 1): editor com capa grande no topo (`aspect-square w-[min(88vw,22rem)]`), vazio "Arraste músicas para cá", desktop (lg) com lista à esquerda e sugestões/busca à direita, arrastar sugestão → lista (HTML5 DnD, `TIPO_ARRASTE`); celular mantém o painel "Adicionar faixas". Falta: arraste por toque das sugestões para a lista, prévia de 15 s ao tocar na capa (já há no botão da capa da linha), E2E criar→adicionar→publicar. #267 item 4 (prints) depende de navegador logado. Depois: #276 (CPU por rota), #274, #266, #271.


0000000000000. 2026-12-06 (82ª) PR `item-308-play-destaque`: #308 fatia 2: `/faixa/<id>?de=radio` destaca o play (sem autoplay), `og:url`/`siteName` na faixa, E2E. Falta #308: og:image pré-gerada no B2 (item 3, JPEG ≤300 KB via proxy de áudio + script no Actions), meta tags em playlist/álbum/perfil, painel de compartilhar nas demais telas (item 1), smoke pós-deploy.

0000000000000. 2026-12-07 (83ª) PR `item-308-meta-tags`: #308 item 4 parcial: `lib/compartilhar/meta.ts` + `generateMetadata` em álbum, playlist (pública/Seleção) e perfil (og/twitter, imagem `/og.png`); teste em `tests/compartilhar-meta.test.ts`. Falta #308: og:image pré-gerada no B2 (item 3), painel nas demais telas (item 1), meta da story já existe, smoke pós-deploy. #267 espera prints (login), #273 E2E precisa de conta de teste, #276 falta medir CPU (wrangler tail, sem token no runner).

0000000000000. 2026-12-07 (84ª) PR `item-317-sessao-google-topo`: #317 (urgente): `/auth/renovar` + `renovarSessaoOuSegue` (playlist do dono com token expirado não vira 404, sem depender do proxy no Worker), `/diagnostico` (marcador `x-radioon-proxy`, link em Configurações > Sobre), `observability` no wrangler, GIS com `use_fedcm_for_button` e sem `login_hint`, avatar do topo 36 px alinhado à base. Falta: Julio mandar print de `/diagnostico`; conferir se o proxy rodou ("não" = hipótese do 404 confirmada); testar Google no Android; fechar #306 citando #317.
- 2026-12-07 (85ª) PR `item-326-playlist-erro`: #326 parcial: `lerPlaylist` separa ausente/erro (erro mostra "Código: X · passo", nunca 404; log com código PGRST), `/diagnostico?playlist=<id>` (dono logado, passo a passo) e link "Diagnosticar" nos rascunhos da Minha rádio. Causa real ainda NÃO achada: Julio abre "Minha playlist 15" e manda print do código/diagnóstico. Item 3 (verificar banco) = workflow somente leitura `verificar-banco.yml` + `scripts/banco/verificar-playlists.sql` em PR protegido separado (trava do Julio). Item 5 (E2E com Supabase local no CI) não feito: exige mudar o gate (protegido). Fila: #320–#323 (ajustes, Biblioteca v2, gráficos, perfil artista), #308, #276, #274, #273, #271, #267.

- 2026-12-07 (86ª) PR `item-326-pgrst201`: **causa do #326 achada**: em produção até um id inexistente mostrava `Código: PGRST201 · select-minimo` (embed ambíguo: `playlist_saves` (playlist_id, user_id→profiles, PK composta) criou um 2º caminho playlists↔profiles e `profiles(display_name)` falhava sempre). Correção: `profiles!curator_id(display_name)` em `lib/playlists/queries.ts` e `diagnostico.ts`; teste `tests/embed-profiles-ambiguo.test.ts` (todo embed de profiles exige dica). Provável mesma causa de #273/#306/#317. Depois do deploy: `curl` em `/playlist/<uuid inexistente>` deve dar 404 sem 'Código'; Julio confirma no celular e fechar #326/#273 (item 1). #320 espera a trava do PR #324 (migration). Fila: #321–#323, #308, #276, #274, #271, #267.
0000000000000. 2026-12-07 (87ª) PR `item-308-painel-telas`: #308 item 1: `components/botao-compartilhar.tsx` (abre `PainelCompartilharAlvo`, Esc fecha) na faixa, no álbum e no Player On (`cartao-no-ar.tsx`, link `?de=radio`); X no painel (`linksRedes().x`); `cartaoUrl` opcional (sem ele some Instagram/Baixar cartão). Falta #308: botão no perfil (depois do #319, mesmo arquivo), og:image pré-gerada no B2 (item 3), smoke pós-deploy. Rebaseados nesta execução (sem o CONTEXTO deles): #324 (#320, migration `20261207000000`) e #319 (#274, migration renomeada `20261207010000`); ambos esperam a trava do Julio; quando um entrar, rebasear o outro (ambos tocam `app/minha-radio/page.tsx`). Dependabot #316 mergeado. #326 espera confirmação do Julio (causa PGRST201 corrigida no #328).


## Próximos passos antigos (arquivados em 2026-12-07)

0000000000000. 2026-12-07 (90ª) Bump do #316 sem o Next mergeado (#335; validado com `opennextjs-cloudflare build` + `wrangler dev` local; deploy verde, `/api/health` 200). PR `item-323-identidade` (#323): migration aditiva `20261207020000_perfil_identidade` (moods, `soa_como`, `ouca_primeiro`), `lib/perfil/identidade.ts`, `components/identidade-artista.tsx` e `ouca-primeiro.tsx`; edição na aba Artista (`perfil-identidades.tsx`); ordem nova do painel Artista em `app/perfil/[id]/page.tsx` (DECISIONS 147). Migration espera a trava do Julio (como #324). Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito), #321 (Biblioteca v2), #308 item 3 (og:image no B2). #326/#273 esperam confirmação do Julio no celular.
0000000000000. 2026-12-07 (89ª) #332 (urgente, criada do pacote 7485880349 da #128) em produção pelo PR #333 e fechada: `BotaoGoogle` é botão nosso (logo `public/brand/google-g.svg`, prop `rotulo`), sem `renderButton` nem `use_fedcm_for_button`; no toque `prompt()` com FedCM; sem gaveta (`promptFalhou`) ou 2º toque sem resposta → OAuth `select_account` (DECISIONS 146). Se o Julio reabrir, pedir print do /diagnostico. PR `item-308-perfil`: botão "Compartilhar perfil" ao lado de Seguir (`app/perfil/[id]/page.tsx`) + E2E. Falta #308: og:image pré-gerada no B2 (item 3) e smoke pós-deploy. Próximo livre: #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323 (perfil do artista: identidade visual). Bump do #316 sem `next`/`eslint-config-next` ainda pendente.
0000000000000. 2026-12-07 (88ª) **Rollback**: Dependabot #316 (Next 16.4.6→16.5.0 + 7 pacotes) derrubou o Worker (`/api/health` 500 em 3 deploys); revertido no #330, deploy redisparado verde (run 47837237891). `tests/versao-next.test.ts` reprova Next 16.5.0 (DECISIONS 145). Refazer o bump sem o `next`/`eslint-config-next` (aws-sdk, supabase-js, lucide, pglite, playwright) num PR próprio e validar o deploy; Next 16.5.x só após `opennextjs-cloudflare build` + `wrangler dev` locais. #319 (#274 fatia 1) foi aprovado e está em produção. #324 rebaseado de novo sobre a `main` (espera trava). Próximo livre: #308 botão no perfil (`app/perfil/[id]/page.tsx`, usar `components/botao-compartilhar.tsx`), depois #322 (gráficos: `components/ds` `AnelProgresso`/`BarrasLeves`, Biblioteca e Minha rádio; esperar #324 por conflito) e #323.

0000000000000. 2026-12-07 (94ª) #338 item 3 (PR `item-338-story-playlist`): `lib/stories/playlist.ts` (`storiesDePlaylist`: playlist pública com ≥5 faixas e capa, 24 h desde a criação; id `pl-<id>`, usa o visual do bio + `Story.playlist`), visualizador mostra capa quadrada, título e botão Ouvir (`/playlist/<id>`), sem interações no servidor; ligado na Home e no Explorar. Falta: item 4 do #338 (lista com capinha na Biblioteca/perfil), item 5 (E2E/prints), depois #341 fatia 2, #322, #321.
0000000000000. 2026-12-07 (93ª) Análise #341 fatia 2, sem código: gerar o cartão por conteúdo exige (a) escrita no B2 em `og/` — a chave `S3_WRITE_KEY*` só escreve em `audio/stream/` e o `transcodificar.yml` é protegido (vai no PR protegido semanal de segunda + item na Sessão manual p/ ampliar o prefixo da chave), ou (b) upload do navegador por URL assinada (rota nova tipo `app/api/tracks/upload`) com canvas usando `cartaoSvg`. Não usar `/api/tracks/<id>/capa` como og:image: é 302 para URL assinada (expira, robôs podem não seguir). Rasterizar no Worker não cabe (3 MB/10 ms). Caminho sugerido: (b) para faixa/playlist ao publicar/trocar capa, `?v=` na URL do proxy. Depois #338 itens 3–4, #322, #321.
0000000000000. 2026-12-07 (92ª) Caixa 7491463232 → #341 (urgente, cartão player; executa o item 3 da #308). PR `item-341-cartao-player` (fatia 1): `lib/compartilhar/cartao.ts` (SVG por tipo faixa/playlist/álbum/perfil/marca, textos cortados; testes), `scripts/gerar-og-marca.mjs` (sharp devDependency) gera `public/og.jpg` (19 KB, sem domínio; `/og.png` redireciona), meta og/twitter em faixa/story/playlist (playlist não pública também devolve og:title/og:image). Próximo (#341 fatia 2): rasterizar o cartão por conteúdo (canvas no navegador ao publicar/editar capa + upload ao B2 em `og/`, ou script no Actions p/ os antigos), servir via proxy de áudio com `?v=`, apontar `metaCompartilhavel` para a URL por conteúdo, smoke pós-deploy com User-Agent de robô e anexar imagens na #341; ao concluir fechar #308. Depois #338 itens 3–4, #322, #321. #267 (item 4, prints) e #276 (resta vercel.json/autonomo, protegido) seguem abertas.
0000000000000. 2026-12-07 (91ª, cont.) #337 em produção (#339). PR `item-338-vitrine` (#338 itens 1–2): `lib/playlists/vitrine.ts` (`quemFaz`, `playlistsEmDestaque`), `components/vitrine-playlists.tsx` (`CarrosselPlaylists`, `QuemFaz` com `fotosDePerfis`), Explorar sem Artistas/Playlisters em alta/lista Playlists, Rádio com "Playlists em destaque" após as abas; `PlaylistSemana` ganhou `mosaico`, `capaPropria` (lê `cover_path`), `createdAt` (DECISIONS 149). Próximo: #338 item 3 (story "Nova playlist" ao publicar: `app/playlist/actions.ts` `publicar` + rodízio como o story de bio em `lib/stories/bio-queries.ts`; respeitar #271) e item 4 (lista com capinha 56 px na Biblioteca `app/biblioteca` e no perfil, chips Todas/Publicadas/Rascunhos); depois #322, #321, #308 item 3.
0000000000000. 2026-12-07 (91ª) Caixa 7491197721 → #337 (urgente) e #338; #326 fechada (Julio confirmou). PR `item-337-editor-v2`: `components/editor-playlist.tsx` reescrito (uma coluna, gaveta com abas `faixasDaAba`, +/✓, contador, Desfazer, rodapé fixo com progresso/Publicar; desktop painel à direita); `hub.tema.faixas` em `lib/radio/queries.ts`; capa grande na página pública (refaz #297); demo vazia …0702 (DECISIONS 148). Próximo: #338 (Explorar `app/explorar`, Rádio `components/secoes-radio.tsx`, story automático ao publicar em `app/playlist/actions.ts` `publicar`, lista com capinha na Biblioteca/perfil), depois #322, #321, #308 item 3.
0000000000000. 2026-12-09 (97ª) #322 (PR `item-322-aneis`): `lib/radio/kpis.ts` (+ `tests/kpis.test.ts`), `AneisKpi` e `ColunasPorDia` em `components/ds`, usados na aba Ouvinte e no painel do artista; rótulos de dia unificados ("seg"… "hoje"). Artista sem "seguidores novos" (sem dado na semana): usa ouvintes, dias ativos e faixa top. Falta: print 360 px nos 3 temas (E2E/axe) e fechar #322. Depois #321 (Biblioteca v2); #341 fatia 2 segue dependente do PR protegido.
0000000000000. 2026-12-08 (96ª) Caixa 7525734275 → #346 (Diário e resenhas; `pausado`, não iniciar). #338 fechada. Próximo na fila: #322 (gráficos em 2 colunas, componente único) ou #321 (Biblioteca v2); #341 fatia 2 depende do PR protegido/Sessão manual (ver 93ª). Perfil/Explorar: `PlaylistsDaSemana` agora com capinha 56 px (PR `item-338-lista-perfil`).
0000000000000. 2026-12-08 (95ª) #338 item 4 (PR `item-338-lista-capinha`): Biblioteca usa `components/lista-playlists.tsx` (linhas com capa/mosaico 56 px, subtítulo "Publicada · N faixas"/"Rascunho", chips Todas/Publicadas/Rascunhos, ⋯ Editar/Compartilhar/Apagar; regras em `lib/playlists/lista.ts` + teste). Falta: lista igual no perfil do dono, item 5 do #338 (E2E/prints; e2e antigo de `rascunhos` na Biblioteca, se houver, usa `details` removido), depois #341 fatia 2, #322, #321.


## Movidos do CONTEXTO em 2026-12-17

- [x] **PR protegido semanal #212** — mergeado em 2026-11-24 (trava aprovada): `ler-ctl` no `worker-deploy` + actions majors.
- [x] **#78 Fase C** — fechada em 2026-11-24: `ctl` com 4 escritas/dia (0,4% da cota), 16,7 MB no KV, 0 direto ao B2.
  Medir de novo após o beta: `gh workflow run worker-deploy.yml -f acao=ler-ctl` (sem trava).
- [x] **Revisão pré-beta (qualidade)** — fatias 1 (#215) e 2 (#216) em produção; fatia 3 em produção
  (#217; DECISIONS 131: TBT alto da Home era artefato do ambiente; Explorar em paralelo; favicon 63 → 20 KB).
- [x] **TypeScript 6 e `@types/node` 26** — PR `deps-ts6` (49ª): sem mudança de código nem do tsconfig (DECISIONS 132).
- [x] **#323 Identidade do artista** — em produção (#336).
- [x] **#337 Editor de playlist v2** — em produção (#339); #273, #320 e #326 fechadas; PR #297 fechado.
- [x] **#338 Playlists em vitrine** — itens 1–4 em produção (#340, #344, #345); perfil já mostra playlists públicas em carrossel com capa; sem e2e antigo a ajustar.
- [x] **#341 Cartão player** — fechada em 14/12 pela #385 (cartão gerado no Actions, `og_auto`); #308 fechada.
- [x] **#351 Cadência** — PR #352 mergeado em 10/12 (529a0b5); #351 e #361 fechadas.
- [x] **#267 Stories** e **#321 Biblioteca v2** — em produção (#356, #357), fechadas.
- [x] **#365 Google sem "supabase.co"** — URI conferido em 11/12; retorno próprio ligado por padrão (PR `item-365-retorno-ligado`; reverter: `GOOGLE_RETORNO_PROPRIO=0`). #365 fechada.
- [x] **#371 Encadear até o teto** — #372 mergeado (trava aprovada); #365 e #369 fechadas.
- [x] **Sprint 2026-49 item 1 (JS do caminho crítico)** — PR `sprint49-js-caminho-critico` (DECISIONS 157): sem polyfill de `Buffer` no cliente e player cheio sob demanda; e2e "nome na barra" espera o streaming (instável no CI); `/termos` −21 KB gz, `/explorar` −13, `/` −9,5. Itens 2–3 sem pendência.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
2026-12-26 (4): `correcoes-385-mobile-visual` migrou (PR `qualidade-e2e-correcoes-v3`; teste da gaveta ☰ e da foto do menu removidos, ficam Compartilhar, Criar › Playlist e Suas faixas; sem rodar local, valida o gate). Restam 7 specs com `usarNavLegada`; próximo: `navegacao-404-mobile-visual`.

2026-12-26 (3): `conquista-398-mobile-visual` migrou (PR `qualidade-e2e-conquista-v3`; papel na aba Você, ＋ via `nav-criar`; sem rodar local, valida o gate). Restam 8 specs com `usarNavLegada`; próximo: `correcoes-385`.

2026-12-26 (2): `login-google-mobile-visual` migrou (PR `qualidade-e2e-login-v3`; teste da gaveta ☰ removido, o do painel de Seguir cobre). Restam 9 specs com `usarNavLegada`.

2026-12-26: `instalar-mobile-visual` migrou para a v3 (PR `qualidade-e2e-instalar-v3`: item em `/voce`; sem rodar local, Playwright não instala no runner, valida o gate). Restam 10 specs com `usarNavLegada`.


## Próximo passo — registros antigos (movidos em 28/12)

2026-12-28: `stories-bio-mobile-visual` migrou (PR `qualidade-e2e-stories-bio-v3`; testes dos cards de bio da Home removidos, a Rádio v3 tem bolinhas; fica só o do Explorar; sem rodar local, valida o gate). Restam 3 specs com `usarNavLegada` (stories-interativos, stories, radio); próximo: `stories-mobile-visual`.

2026-12-27 (3): `conexoes-433-mobile-visual` removido (só testava a gaveta ☰ legada, sem equivalente na v3). PR `qualidade-e2e-conexoes-v3`. Restam 4 specs com `usarNavLegada` (stories-interativos, stories, stories-bio, radio); próximo: `stories-bio-mobile-visual`.

2026-12-27 (2): `biblioteca-mobile-visual` removido (só testava a Biblioteca legada; `nav3-475` cobre `/biblioteca` → Seus salvos). PR `qualidade-e2e-biblioteca-v3`. Restam 5 specs com `usarNavLegada`; próximo: `conexoes-433-mobile-visual` (testa a gaveta ☰, sem equivalente na v3: remover os testes da gaveta, migrar o resto).

2026-12-27: `navegacao-404-mobile-visual` migrou (PR `qualidade-e2e-404-v3`; testes da gaveta ☰, topo legado e 4b removidos; teste 2 abre o story pela Rádio; sem rodar local, valida o gate). Restam 6 specs com `usarNavLegada`; próximo: `biblioteca-mobile-visual`.

2026-12-24. **#475** (Navegação v3) concluída: fatia 3 (PR `item-475-fatia3`, DECISIONS 206) ligou a v3 para todos
(`radioon_nav3=0` reverte), `/biblioteca` → `/explorar#seus-salvos` (`components/seus-salvos.tsx`), CLAUDE.md atualizado; prints em
`prints/475-f3`. **Próximo (qualidade, executar direto):** migrar para a v3 os 11 specs que ainda usam `usarNavLegada` (`e2e/nav-legada.ts`;
stories passam a abrir pelas bolinhas da Rádio, legal/conta pela aba Você). `diagnostico-topo`, `icones-phosphor` e `home` já migraram; `radio.spec.ts` (701 linhas) tem 5 testes a reescrever na v3: 3 abas (l.13), Home sem círculos (l.25), stories no Explorar (l.357), gaveta lateral (l.533), Biblioteca visitante (l.575); o teste Player On (l.54) já falha local na nav antiga (investigar). Já migraram (PR
`qualidade-e2e-nav-v3`); `biblioteca-mobile-visual` e `conexoes-433` testam a Biblioteca e a gaveta ☰ (sem equivalente na v3): saem junto
com a remoção de `NavInferior`, do menu ☰ e da página antiga da Biblioteca. (Títulos dos trilhos em "Seus salvos" já são h3: PR `qualidade-seus-salvos-h3`.)
Pendente do Julio: #472 (migrations `bio_150` e `capa_perfil` fora da allowlist; produção degrada sem `capa_key`). Sprint 2026-52
(#464) item 3: PR `qualidade-capa-ouca`. Ler comentários novos do Julio também em issues fechadas da última semana.
Prints: spec temporária `e2e/zz-prints-mobile-visual.spec.ts` (o projeto `android` só casa `mobile-visual`; `--workers=1`), cookie
`radioon_demo_perfil=1` para ser dono da Lia Norte.
E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright
install chromium`; antes de novo build, matar o servidor por PID com `for p in $(pgrep next-server); do kill $p; done`;
`pkill -f` mata o próprio shell). `/api/health` falha local (sem SHA): esperado.



### Próximos passos antigos (movidos em 30/12)

2026-12-30: #504 (urgente, da Caixa) feita no PR `item-504-radio-explorar-antes` (DECISIONS 210): Rádio e Explorar como antes da nav v3, Salvos em `/voce/salvos`. Sem Supabase local: sem prints nem E2E locais; o gate valida (se falhar, ajustar `e2e/stories-bio-mobile-visual.spec.ts`, restaurado da versão de cartões, e `nav3-475`). Prints 360 px dos 3 temas pendentes (pedidos na issue). #497 segue aguardando o aprovado do Julio (PR #503 rascunho).

2026-12-29 (3): #497 só Vibes (correção do Julio): o gate mergeou o 1º PR (#500) sozinho por não estar em rascunho; revertido no #502. Mudança refeita no **PR #503 em rascunho** (prints em `prints/497-f1`; DECISIONS 208), **aguarda o "aprovado" do Julio na issue #497**. Ao aprovar: `git rebase origin/main` no branch `item-497-vibes-escala-v2` (conflito esperado só em DECISIONS.md: manter 208 e 209), `gh pr ready 503`, gate mergeia, fechar #497. **Regra: item com checkpoint "aprovado antes do merge" abre PR com `--draft`.** #498 entregue (PR #501: pinça 40–200 %, gesto por transform direto, E2E com dois toques via CDP; GIF em `prints/498-f1`; DECISIONS 209). Depois: fila vazia → propor itens do `docs/PLANO.md`.

2026-12-29 (2): #496 feita (PR `item-496-player-ancora`: Player On âncora, stories abaixo; DECISIONS 207; sem prints locais, gate valida). Fila: #497 (complexa, 1ª fatia com checkpoint do Julio: Vibes, mini player e perfil do artista) e #498 (gestos no editor de stories, GIF antes do merge).

2026-12-29: `radio.spec.ts` migrou para a nav v3 e `e2e/nav-legada.ts` foi removido (PR `qualidade-e2e-radio-v3`; sem Supabase local não deu para rodar o spec, o gate valida: se falhar, ajustar o teste apontado — nav v3, Biblioteca→Explorar › Seus salvos, "Home segue a ordem"). Removidos: Stories na linha do Explorar e gaveta ☰ (sem equivalente v3; visor coberto por `stories-mobile-visual`). Item #475 de migração de E2E concluído; próximo: fila vazia, propor itens do `docs/PLANO.md`.

2026-12-28 (3): `stories-interativos-mobile-visual` migrou (PR `qualidade-e2e-interativos-v3`; testes do visor abrem pela Rádio com cookie `radioon_demo_segue`; sem rodar local, valida o gate). Resta `radio.spec.ts` com `usarNavLegada` (+ `nav-legada.ts`); próximo: migrar `radio.spec.ts` e remover `nav-legada.ts`.
