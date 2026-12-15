# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261214000000_remover_destaque` (aditiva; `migracao` roda no merge e pede a aprovação do ambiente `producao-db`).
- **Áudio:** B2 + proxy `radioon-audio.radioon.workers.dev` (cache em KV) ligado desde 2026-11-14 (DECISIONS 93).
- **Entregue:** ciclos 0–5, Fase UX, redesenho mobile, Fases A–C, Stories v2, Navegação v2, Configurações fatia 1,
  Login v2 (fatias 1–2), Playlists v2 (fases 1–2), Skills de qualidade + axe + Lighthouse (aviso), Aparência (destaque,
  texto maior, animações, tema claro/automático), Som (equalizador), exportar dados, Seus gostos, foto própria do perfil,
  primeiro acesso com gostos. CI verde na `main`.
- **Sprint 2026-51** (#379) aprovado em 14/12 13:27 (de novo às 17:27); itens 3 (Next 16.5.1, #384), 4 (#382) e 5 (#383) em produção. PR protegido semanal: nenhum pendente.
- **Fila (issues):** #386 e #387 (checkpoints entregues, aguardam "aprovado"), #354 (dados até ~18/12).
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
- [x] **#341 Cartão player** — fechada em 14/12 pela #385 (cartão gerado no Actions, `og_auto`); #308 fechada.
- [x] **#351 Cadência** — PR #352 mergeado em 10/12 (529a0b5); #351 e #361 fechadas.
- [x] **#267 Stories** e **#321 Biblioteca v2** — em produção (#356, #357), fechadas.
- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatias 1–4 em produção (#360, #362, #363, #364; DECISIONS 155); fatia 5 (RUM + painel, #377, DECISIONS 162) e fatia 6 (tempo por consulta no log + `Server-Timing: auth` no proxy, PR `item-354-server-timing`, DECISIONS 163). Falta: juntar ~1 semana de amostras (até ~18/12) e postar na #354 a tabela BR/US (TTFB e som, mediana/p75) e o resumo dos `[tempo] consulta` (Workers Logs); Cache API só com domínio próprio.
- [x] **#365 Google sem "supabase.co"** — URI conferido em 11/12; retorno próprio ligado por padrão (PR `item-365-retorno-ligado`; reverter: `GOOGLE_RETORNO_PROPRIO=0`). #365 fechada.
- [x] **#371 Encadear até o teto** — #372 mergeado (trava aprovada); #365 e #369 fechadas.
- [x] **Sprint 2026-49 item 1 (JS do caminho crítico)** — PR `sprint49-js-caminho-critico` (DECISIONS 157): sem polyfill de `Buffer` no cliente e player cheio sob demanda; e2e "nome na barra" espera o streaming (instável no CI); `/termos` −21 KB gz, `/explorar` −13, `/` −9,5. Itens 2–3 sem pendência.
- [x] **#271 Ciclo de vida** — itens 4 (#301), 5–6 (#370), fatia 1 (#374) e fatia 2 (PR `item-271-destaques`, DECISIONS 160: Destaques no Arquivo e no perfil, arquivar/republicar playlist, E2E do item 7). Pendente opcional: remover destaque (exige migration aditiva).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- [x] **#188 Eficiência** — fechada em 2026-11-23 (medição na #71: PRs/item 6,9 → 3,0; minutos/item 67 → 36).
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-15 (2ª execução, manual). Limite de uso: 14/12 15:24 BRT (run 49358699144), já retomado. **#386** e **#387 fatia 1**
(checkpoints) entregues; ambas aguardam "aprovado" do Julio (comentários nas issues). #387: protótipos em `/prototipo/387`
(DECISIONS 169), prints em `prints/387` (editor, texto na tela, figurinhas, story montado, arrastando para a lixeira, música
pequeno/médio/grande, pacote, ícones; 360 px e desktop; 3 temas); `@phosphor-icons/react` 2.1.10 instalado (MIT).
**Próximo:** (a) **#386 após o "aprovado"**: ligar `components/envio/partes.tsx` em `components/upload-form.tsx` (etapas,
rascunho em localStorage, onda real por Web Audio, recorte com `recorte-foto.tsx`, EP com lista arrastável), topo inline +
selo do tema + rodapé leve em `components/editor-playlist.tsx`, `CapaVinil` em `components/player-cheio.tsx`; E2E de faixa
avulsa e EP; depois remover `app/prototipo/386`, `components/prototipo/prototipo-386.tsx` e a spec. (b) **#387 após o
"aprovado"**: em `components/editor-story/editor.tsx` trocar `PainelTexto` pelo modo de digitação do protótipo, gestos por
`transform` direto no nó, Desfazer; figurinhas do pacote no palco e na exportação (`exportar.ts`: SVG → Image, fontes
embutidas); cartão de música 3 tamanhos substitui `figurinha.ts`; trocar lucide → Phosphor por `lib/icones/mapa-phosphor.ts`
(fatia própria, todos os arquivos; tirar `lucide-react` no fim); E2E criar story com texto + figurinha + música. (c) Tela
apagada: `/diagnostico` › "Pausas sem toque" e Workers Logs `[pausa]` quando o Julio testar. (d) #354 a partir de ~18/12.
E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes de novo build, matar o
servidor por PID com `for p in $(pgrep next-server); do kill $p; done`: servidor velho segura a porta e serve chunks errados;
`pkill -f` mata o próprio shell). Prints: `PRINTS_DIR=/tmp/x pnpm exec playwright test e2e/prototipo-387-mobile-visual.spec.ts
--project android`. Worker local: `pnpm exec opennextjs-cloudflare build` + `pnpm exec wrangler dev --port 8787`.
