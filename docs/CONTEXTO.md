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

0000000000000. 2026-12-07 (85ª) PR `item-326-playlist-erro`: #326 parcial: `lerPlaylist` separa ausente/erro (erro mostra "Código: X · passo", nunca 404; log com código PGRST), `/diagnostico?playlist=<id>` (dono logado, passo a passo) e link "Diagnosticar" nos rascunhos da Minha rádio. Causa real ainda NÃO achada: Julio abre "Minha playlist 15" e manda print do código/diagnóstico. Item 3 (verificar banco) = workflow somente leitura `verificar-banco.yml` + `scripts/banco/verificar-playlists.sql` em PR protegido separado (trava do Julio). Item 5 (E2E com Supabase local no CI) não feito: exige mudar o gate (protegido). Fila: #320–#323 (ajustes, Biblioteca v2, gráficos, perfil artista), #308, #276, #274, #273, #271, #267.
0000000000000. 2026-12-07 (84ª) PR `item-317-sessao-google-topo`: #317 (urgente): `/auth/renovar` + `renovarSessaoOuSegue` (playlist do dono com token expirado não vira 404, sem depender do proxy no Worker), `/diagnostico` (marcador `x-radioon-proxy`, link em Configurações > Sobre), `observability` no wrangler, GIS com `use_fedcm_for_button` e sem `login_hint`, avatar do topo 36 px alinhado à base. Falta: Julio mandar print de `/diagnostico`; conferir se o proxy rodou ("não" = hipótese do 404 confirmada); testar Google no Android; fechar #306 citando #317.
0000000000000. 2026-12-07 (83ª) PR `item-308-meta-tags`: #308 item 4 parcial: `lib/compartilhar/meta.ts` + `generateMetadata` em álbum, playlist (pública/Seleção) e perfil (og/twitter, imagem `/og.png`); teste em `tests/compartilhar-meta.test.ts`. Falta #308: og:image pré-gerada no B2 (item 3), painel nas demais telas (item 1), meta da story já existe, smoke pós-deploy. #267 espera prints (login), #273 E2E precisa de conta de teste, #276 falta medir CPU (wrangler tail, sem token no runner).
0000000000000. 2026-12-06 (82ª) PR `item-308-play-destaque`: #308 fatia 2: `/faixa/<id>?de=radio` destaca o play (sem autoplay), `og:url`/`siteName` na faixa, E2E. Falta #308: og:image pré-gerada no B2 (item 3, JPEG ≤300 KB via proxy de áudio + script no Actions), meta tags em playlist/álbum/perfil, painel de compartilhar nas demais telas (item 1), smoke pós-deploy.
000000000000. 2026-12-06 (81ª) PR `item-308-painel-player`: #308 fatia 1: Player cheio abre `PainelCompartilharAlvo` (link `/faixa/<id>?de=radio`, texto "Tocando agora na radioOn: título — artista", sem arquivo); Instagram copia o link. Falta #308: og:image pré-gerada no B2 (item 3), play em destaque com `?de=radio`, meta tags, testes/E2E. #267 só espera prints (login), #273 E2E precisa de conta de teste.
00000000000. 2026-12-05 (80ª) PR `item-309-login-hint`: `login_hint` (último e-mail Google do aparelho, lido do token em `localStorage`) no fallback por redirect (`CampoDicaGoogle`). Detecção de WebView já existia (`navegadorInterno`). #273 fatia 2: arraste por toque das sugestões descartado (no celular as sugestões ficam em painel; o + cobre); falta só E2E criar→adicionar→publicar (precisa de conta de teste). Causa do fallback no workers.dev não diagnosticável no runner (origem já está em `GOOGLE_ORIGENS_PADRAO`; conferir a origem no Google Cloud). Falta #309: `exigirConta` único e E2E de Seguir/avatar. Depois: #267 (prints), #276, #308, #274, #271.
0000000000. 2026-12-05 (79ª) PR `item-309-aviso-pontos`: aviso "Entre para guardar seus pontos" no mini player (visitante, 1x/sessão, 6 s; evento `radioon:pontos` disparado pelo heartbeat quando `points>0`). `pedirLogin` já é o helper único de exigirConta. Falta na #309: login_hint, causa do fallback no workers.dev, detecção de WebView, E2E (visitante sem prompt, Seguir abre painel, avatar). Depois: #267, #273 fatia 2, #276, #308, #274, #271.
000000000. 2026-12-05 (78ª) Caixa 7425419696 → #308 (compartilhar v2; substitui #266) e 7425484388 → #309 (login sem interrupção). PR `item-309-login`: sem One Tap automático (removido `OneTapGoogle`/`podeMostrarOneTap`), `prompt=select_account` no fallback por redirect, avatar no botão do menu logado (aria-label "Menu da conta"). Falta na #309: `exigirConta` único, aviso de pontos do visitante, login_hint, causa do fallback no workers.dev, E2E de avatar/Seguir. Fila: #309 (resto), #267 (prints, depende de login), #273 fatia 2, #276, #308, #274, #271.
00000000. 2026-12-04 (77ª) Caixa 7425368653 → #306 (404 ao criar playlist no Worker). PR `item-306-criar-playlist`: `criarRascunho` devolve `{ok,id}` (sem `redirect` de action) e `NovaPlaylist` navega por `router.push`; `obterPlaylist` registra o motivo do null. Hipótese (não reproduzida: runner sem service role/conta de teste): o redirect de server action renderiza o destino dentro da resposta da action e falha no OpenNext. Falta (protegido, vai ao PR semanal): passo de smoke pós-deploy em `deploy-cloudflare` com conta de teste (itens 1, 4, 5 da #306). Conferir `wrangler tail` após o deploy.
0000000. 2026-12-04 (76ª) #273 item 2 (fatia 1): editor com capa grande no topo (`aspect-square w-[min(88vw,22rem)]`), vazio "Arraste músicas para cá", desktop (lg) com lista à esquerda e sugestões/busca à direita, arrastar sugestão → lista (HTML5 DnD, `TIPO_ARRASTE`); celular mantém o painel "Adicionar faixas". Falta: arraste por toque das sugestões para a lista, prévia de 15 s ao tocar na capa (já há no botão da capa da linha), E2E criar→adicionar→publicar. #267 item 4 (prints) depende de navegador logado. Depois: #276 (CPU por rota), #274, #266, #271.
