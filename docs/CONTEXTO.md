# Contexto do radioOn

Fonte de verdade do agente: estado atual, fila e pendências. **Limite: 8 KB.** Histórico (itens concluídos,
execuções antigas): `docs/historico/CONTEXTO-AAAA-MM.md`, não lido por padrão. Decisões: índice em
`docs/DECISIONS.md`, texto completo em `docs/historico/decisoes.md` (ler só o tema da tarefa).

## Estado atual

- **Produção:** https://radioon.radioon.workers.dev (Cloudflare Workers, `deploy-cloudflare.yml` após cada merge de código; #276). Vercel pausada até 02/01/2027.
- **Banco:** Supabase `radioon` (us-west-2), RLS em todas as tabelas; última migration `20261218000000_escuta_origem` (#427) (aditiva; `migracao` roda no merge e pede a aprovação do ambiente `producao-db`).
- **Áudio:** B2 + proxy `radioon-audio.radioon.workers.dev` (cache em KV) ligado desde 2026-11-14 (DECISIONS 93).
- **Entregue:** ciclos 0–5, Fase UX, redesenho mobile, Fases A–C, Stories v2, Navegação v2, Configurações fatia 1,
  Login v2 (fatias 1–2), Playlists v2 (fases 1–2), Skills de qualidade + axe + Lighthouse (aviso), Aparência (destaque,
  texto maior, animações, tema claro/automático), Som (equalizador), exportar dados, Seus gostos, foto própria do perfil,
  primeiro acesso com gostos. CI verde na `main`.
- **Sprint 2026-51** (#379) aprovado em 14/12 13:27 (de novo às 17:27); itens 3 (Next 16.5.1, #384), 4 (#382) e 5 (#383) em produção. PR protegido semanal: nenhum pendente.
- **Fila (issues):** #431 (urgente) entregue (PR `item-431-topo-base-on`, DECISIONS 188; prints em `prints/431`). Novas (pacotes de 17/12 20:36–20:40): #432 Rádio sem chips (lista completa no Explorar) e #433 carrossel de conexões com "Para conhecer". #428 (urgente) fatia 1 = checkpoint de design em produção (#429, DECISIONS 186), espera o "aprovado" do Julio na #428; #427 entregue (PR `item-427-origem-escuta`, DECISIONS 187; a migration `20261218000000_escuta_origem` pede a aprovação do `producao-db` — até lá a origem não grava e os blocos ficam ocultos).
  #405, #406 e #421 concluídas (#422–#424 e PR `item-421-envio-progressivo`, DECISIONS 184–185);
  #419/#420 fechadas como duplicadas (pacote 7812679757 → #425). #354 espera dados (~18/12).
  Pausadas: #399, #407–#410, #414.
- **Limite de uso:** 17/12 13:27 BRT (5 h; retomada 19:50 UTC).
- **Vercel:** em 2026-11-24 o push do #217 não gerou deploy (sem status no commit). Correção sem o Julio: `POST /v13/deployments`
  com `gitSource` (github, `ref` main, `sha`) e `target: production`, com o `VERCEL_TOKEN` do agente; conferir `/api/health`.

## Fila

Legenda: `[ ]` livre · `[~]` em andamento · `[x]` concluído · `[!]` bloqueado. Ordem do **Sprint 2026-48** (#213, aprovado em 24/11).

- [x] **#274 Perfil público do artista** — fatias 1 (#319), 2 (#358) e 3 (PR `item-274-topo-rolagem`: topo encolhe, nome na barra, ouvintes do mês, prints nos 3 temas; DECISIONS 152). Fechada em 10/12 (prints no branch `prints`, pasta 274-f3).
- [~] **#354 Desempenho por país** — fatias 1–4 em produção (#360, #362, #363, #364; DECISIONS 155); fatia 5 (RUM + painel, #377, DECISIONS 162) e fatia 6 (tempo por consulta no log + `Server-Timing: auth` no proxy, PR `item-354-server-timing`, DECISIONS 163). Falta: juntar ~1 semana de amostras (até ~18/12) e postar na #354 a tabela BR/US (TTFB e som, mediana/p75) e o resumo dos `[tempo] consulta` (Workers Logs); Cache API só com domínio próprio.
- [x] **#271 Ciclo de vida** — itens 4 (#301), 5–6 (#370), fatia 1 (#374) e fatia 2 (PR `item-271-destaques`, DECISIONS 160: Destaques no Arquivo e no perfil, arquivar/republicar playlist, E2E do item 7). Pendente opcional: remover destaque (exige migration aditiva).
- [x] **#120 Login v2** — código de 6 dígitos ligado (50ª, PR `item-120-codigo-ligado`; DECISIONS 133) após o item 6 da
  Sessão manual. Reverter sem código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
- [~] **#221 Vercel: Function Storage no limite** — PR `vercel-storage`: `scripts/vercel-ignore.sh` (sem prévia p/ PR só de .md e Dependabot; produção pula só .md). Medição: `.next/server` 42 MB; rotas OG/cartão (`next/og`) ~25–28 MB cada, demais ≤5 MB; nada podável sem remover o recurso. Retention Policy é do Julio.
- [x] **#231–#261** (perfil, temas, player, capas, trilhos, caixa, código, story de bio, editor de story, voltar faixa) — em produção; detalhes em `docs/historico/CONTEXTO-2026-12.md`.
- Pausados até depois do beta (label `pausado`): #140, #189, #145, #146 (ver `docs/PLANO.md`).

## Próximo passo (arranque rápido)

2026-12-18. **(0) #432** (Rádio sem chips: `app/page.tsx`/componentes da Rádio, seção "Todas as faixas" no Explorar, redirecionar o filtro antigo) e **#433** (`components/menu-gaveta.tsx` `CarrosselConexoes`, `/api/conexoes` com sugestões reais, pré-busca no pointerdown). **(a) #428:** ler o comentário do Julio na #428; com "aprovado", implementar a partir dos protótipos
`components/perfil-v3-prototipo.tsx` e `components/numeros-prototipo.tsx` (rotas `/prototipo/perfil-v3` e `/prototipo/numeros`):
`app/perfil/[id]/page.tsx` sem `AbasPerfil` (seções em ordem; gestão só no `EdicaoPerfil`), nova rota de números a partir de
`app/minha-radio/page.tsx` (abas de `lib/perfil/painel.ts`, sem `seus-conteudos`), menu em `components/menu-gaveta.tsx`;
apagar os protótipos ao fim. **(b) #427:** conferir se a `migracao` do `20261218000000_escuta_origem` foi aprovada e se `listen_events.origem` está gravando. **(c) #354:** tabela BR/US do RUM na #354.
Prints: script em `$RUNNER_TEMP` (copiar para a raiz antes de rodar, por causa do `@playwright/test`), cookie
`radioon_demo_perfil=1` para ser dono da Lia Norte. (a) #354 a partir de ~18/12: tabela BR/US do RUM na #354.
E2E local: build e start com `APP_ENV=test NEXT_PUBLIC_SUPABASE_URL=https://e2e.invalid
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=e2e-publishable-key` e `E2E_BASE_URL=http://localhost:3000` (antes: `pnpm exec playwright
install chromium`; antes de novo build, matar o servidor por PID com `for p in $(pgrep next-server); do kill $p; done`;
`pkill -f` mata o próprio shell). `/api/health` falha local (sem SHA): esperado.
