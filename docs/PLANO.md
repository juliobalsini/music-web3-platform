# Plano de produto do radioOn

Roadmap derivado do plano de negócios do Julio. Fonte para o autoplanejamento (regra no
`CLAUDE.md`, "Autoplanejamento"). Estado da fila: `docs/CONTEXTO.md`. Decisões: `docs/DECISIONS.md`.

## Sprints (modelo operacional v2, issue #103)

Toda segunda, a 1ª execução abre a issue **"Sprint AAAA-SS"** (label `sprint`) com até ~5 itens tirados daqui, cada um
com objetivo, risco (baixo/médio/alto), se toca protegidos e execuções estimadas. "aprovado" do Julio aprova o sprint
inteiro ("aprovado exceto X" remove itens). Ao fechar o sprint, o que sobrou volta para o backlog abaixo.

**Sprint 2026-51 (#379, aprovado em 14/12):** (1) fechar #341 (aguarda o Julio abrir playlist/perfil); (2) relatório #354 (~18/12); (3) qualidade contínua; (4) ranking de playlists por escutas válidas — concluído (#382, DECISIONS 164); (5) remover destaque — concluído (DECISIONS 165).

**Sprint 2026-49 (#223, fechado em 14/12):** (1) JS do caminho crítico ✅ (DECISIONS 157, −21 KB gz por página); (2) testes/axe e (3) Dependabot sem pendência.

**Sprint 2026-48 (#213, fechado em 30/11):** aprovado em 24/11. (1) PR protegido #212 ✅; (2) #78 Fase C ✅; (3) TS 6 / @types/node 26 ✅ (DECISIONS 132);
(4) revisão pré-beta de qualidade (fatias 1–3 ✅, DECISIONS 129–131); (5) #120 após o SMTP.

**Sprint 2026-47 (fechado em 23/11; replanejado pelo Julio em 16/11, foco no beta):** (1) #188 Eficiência do agente (urgente); (2) #156 ✅;
(3) #122 ✅ (E2E logado, DECISIONS 127); (4) #125 ✅; (5) #78 Fase C; (6) #185 ✅; (7) #147 ✅.
#120 entra assim que a Sessão manual do SMTP (#135) for concluída.

**Backlog priorizado (entrada do próximo sprint; issues `fila` do Julio passam à frente):**
1. Perfil, Meus envios e Configurações v2 (#125) — ✅ concluída (item 7 é pós-beta).
2. Playlists v2 (#122) — ✅ concluída (E2E logado do editor por rascunho de demonstração, DECISIONS 127).
3. Login v2 (#120) — só ligar o código de 6 dígitos depois do item 6 da Sessão manual.
4. Entrega de áudio, Fase C (#78) — verificação após 48 h com o proxy ligado — baixo.
5. Trilha do artista (#147).
6. TypeScript 6 (#92) e `@types/node` 26 (#93) — ✅ aceitos no Sprint 2026-48 (DECISIONS 132).

## Depois do beta (pausados pelo Julio em 2026-11-16; label `pausado`, sem `fila`)

- #140 Versão desktop (layout para telas grandes).
- #189 Design system v2: movimento, interação e imagem.
- #145 Descoberta v2: busca em linguagem natural e Playlist Score.
- #146 Recompensas v1 e Fanfest (absorve a Central de recompensas, item o).

## Visão

Hub global de música independente que conecta fãs, artistas e curadores. **Play primeiro:**
o público entra e ouve já; o entendimento vem depois. Tudo off-chain até o Ciclo 6.

## Pilares

1. **Descoberta musical é o diferencial**, contra a repetição dos grandes streamings.
2. **Playlists de curadores são o produto principal** (curadoria humana, não algoritmo opaco).
3. **Listen-to-earn** off-chain: ouvir gera pontos; validação só no servidor.
4. **Cada perfil tem seu valor:** ouvinte, artista e curador (hoje); selo, produtor/empresa e marca (depois).

## Estado (2026-11-10)

Ciclos 0–5 e Fase UX concluídos: auth por magic link, upload e player (B2), playlists e
ranking, heartbeats e pontos, home play primeiro, métricas do artista, polimento das telas.

## Roadmap por fases

Cada item é candidato; qualidade roda direto, funcionalidade nova espera aprovação
(ver regra no `CLAUDE.md`). Ordem = prioridade sugerida.

### Fase 1 — Descoberta e curadoria (próxima)
- Busca e filtros de faixas e playlists (gênero, humor, novidade).
- Páginas públicas de artista e de curador (perfil, faixas, playlists).
- Curador: reordenar, ocultar e destacar faixas em playlists; seguir curadores.
- [x] Ranking de playlists por escutas válidas em 30 dias (#382, DECISIONS 164).

### Fase 2 — Central de recompensas por perfil
- Central única: pontos, metas diárias e histórico, com visão própria para ouvinte, artista e curador.
- Recompensas por perfil (ex.: curador pontua por escutas nas suas playlists; artista por
  descoberta). Regras no servidor, `points_ledger` append-only.
- Catálogo de recompensas **sem custo** (reconhecimento, destaque, selos de conquista).

### Fase 3 — Conteúdo e comunidade
- **Stories curtos** de artistas e curadores (áudio/imagem de poucos segundos, expiram).
- **Tutoriais por perfil** (ouvinte, artista, curador), curtos e dentro do app.
- Compartilhamento de faixa e playlist (links com prévia).

### Fase 4 — Fanfest
- Eventos online de descoberta: line-up de artistas independentes, playlists temáticas do
  curador, pontos em dobro durante o evento. Primeiro como página/calendário; ao vivo só
  com serviço gratuito.

### Fase 5 — Artistas: renda mínima e formação
- **Programa de renda mínima para artistas**, com **trilha formativa** (módulos, metas de
  publicação e engajamento). Desenho de regras e orçamento é decisão do Julio; o agente
  só prepara o modelo de dados e a trilha, sem movimentar dinheiro.

### Fase 6 — Novos perfis (pós-MVP)
- **Gravadora/selo** com **cota master** (conta com vários artistas sob o selo).
- **Produtor/empresa** (perfil profissional, créditos em faixas).
- **Marca** com **cota membro** (patrocínio de playlists e eventos).
- Exige ampliar o enum `role`, RLS por organização e decisão de modelo comercial.

## Ciclo 6 — Tokenização e NFTs (BLOQUEADO)

Fora do escopo até o Julio liberar explicitamente. O agente **nunca** propõe nem executa
itens do Ciclo 6.

## Limites permanentes

Sem serviço pago, credencial nova ou troca de provedor. Regras invioláveis do `CLAUDE.md`
(pontos e validação no servidor, RLS, áudio só em B2 assinado, ledger append-only) valem em todas as fases.

## Propostas pendentes de aprovação do Julio

- **Faixa bônus desbloqueada com pontos** *(proposto em 2026-11-10; depende da aprovação do
  Julio na issue do relatório)*. Artistas podem marcar uma faixa extra (demo, ao vivo, inédita)
  como "bônus"; o ouvinte a desbloqueia gastando pontos. O gasto é um lançamento negativo no
  `points_ledger` (append-only, só servidor), com saldo checado no servidor e desbloqueio
  idempotente por usuário e faixa. Sem custo de serviço, sem token on-chain. Riscos a decidir:
  quanto custa cada bônus, se o artista recebe algo, e se desbloquear conta como escuta paga.

## Próximos (registrados em 2026-11-11, após a Fase C)

- **Vídeo em stories** — depende de armazenamento maior que a cota grátis do B2; hoje só texto, imagem e trecho de áudio.
- **Central de recompensas (item o)** — metas diárias e histórico por perfil; resgate **só para contas**
  (pontos de sessão anônima nunca são resgatáveis).


## Entrega de áudio econômica (2026-11-12, issue #78)

Meta: segurar as cotas do B2 (1 GB/dia, 2.500 Classe B) com 20–30 artistas no beta.
- **Fase A** — transcodificação AAC 192 (só origens sem perda/≥256 kbps), loudness medida, ganho no player, Ajustes. *Código pronto; falta workflow e chave de escrita.*
- **Fase B** — Worker `workers/audio-proxy` com cache em KV e `NEXT_PUBLIC_AUDIO_BASE_URL`. *Código pronto; falta workflow, secrets do Worker no ambiente e deploy.*
- **Fase C** — medição após 48 h em produção (relatório). *Depende de A e B no ar.*

## Autonomia de planejamento e segurança (2026-11-12, issue própria)

- **Fase A** — regras no `CLAUDE.md` (aprovação por "aprovado", exceções sem aprovação). *Feita.*
- **Fase B** — `dependabot.yml` (PR #81, aguarda trava), auditoria semanal (`scripts/auditoria-seguranca.mjs`), headers. *Em PR.*
- **Fase C** — E2E mobile com screenshots (`e2e/mobile-visual.spec.ts`). *Em PR.*
- **Fase D** — diagnóstico do modelo do fluxo, no relatório. *Feita (relatório).*
- **Propostas de segurança em aberto:** CSP completa com nonces (médio, 2–3 execuções); `story_reports` sem policy (intencional?);
  PAT sem leitura de alertas de segurança (precisa do Julio).
- **Aprovado (Julio, 2026-11-12), continuar na próxima execução:** pós-#97: redeploy do Worker, validar 200/206, religar o proxy, `transcodificar` lote=5 (precisa de `SUPABASE_SECRET_KEY`), medir CPU/memória (<10 ms) e ganho; avaliar restringir o proxy a `audio/stream/`. *Virou a issue #101 (label `fila`).*

## Stories v2 (issue #113, Julio, 2026-11-13)

- **Fase 1 — experiência** (visualizador em tela cheia, gestos, visto/não visto, compartilhar em linha, grade por perfil, linha no Explorar, link
  compartilhado, pré-carga) e **Fase 2 — interação** (curtir, comentários ≤ 140, reações e figurinhas, moderação, estatísticas do dono, RLS). *Em PR
  (item-113-stories-v2); DECISIONS 87–88.*
- **Stories reposicionados e story de bio automático (issue #156, 2026-11-15):** Home sem círculos, Artistas para conhecer com cards de bio,
  Explorar com stories ordenados, Perfil de artista em Configurações. *Em produção (PR #157, 2026-11-15); DECISIONS 101.* Foto própria com
  recorte para a bio fica com a fatia `covers/` da #125.
- **Pós-beta (registrado, não implementar agora):** mensagem direta (resposta privada ao dono do story) e story com foto/vídeo capturado na hora
  (vídeo depende de armazenamento maior que a cota grátis do B2).

- **Pós-beta (issue #122):** playlists colaborativas e notificações — registrado, não implementar agora.

- **Pós-beta (issue #116, item 7; DECISIONS 98):** remoção física de faixas, álbuns, playlists e stories apagados há mais de 30 dias
  (linhas no banco e arquivos no B2: áudio original, stream, capas, imagens de story). É escrita destrutiva: só com aprovação do Julio e
  pela trava (nunca pelo agente sozinho). Até lá, apagados ficam ocultos por RLS e ocupam espaço no bucket.

- **Pós-beta (issue #116, item 8; DECISIONS 99):** remoção física da conta excluída (linha em `auth.users`/`auth.identities`, que ainda
  guarda o e-mail do Google, perfil, preferências e arquivos no B2). Escrita destrutiva: só com aprovação do Julio e pela trava.

- **Pós-beta (issue #125, item 7):** idioma inglês, crossfade entre faixas e notificações por e-mail — registrado, não implementar agora
  (e-mail depende do SMTP com a marca, item 6 da Sessão manual #135).

## Base visual e correções (issue #124, 2026-11-13)
Design system entregue (`docs/design-system.md`). **Auditoria — telas com cara de painel administrativo** e ordem de migração para os componentes novos:
1. **Enviar música** (`components/upload-form.tsx`): formulário cru com muitos campos e textos explicativos → `Abas` (avulsa/álbum), `Ajuda` para a ficha e a capa, `AnelProgresso` no envio.
2. **Meus envios** (`app/meus-envios`): listas de texto sem capa → `CartaoCapa` horizontal + `ChipStatus` (Publicada/Em processamento/Falhou) + `MenuMais`.
3. **Métricas** (`/metricas`, `app/minha-radio`): números em lista → `LinhaEstatistica`, `GraficoCircular`, `BarrasLeves`.
4. **Pontos** (`/pontos`): lista de eventos → `AnelProgresso` (meta diária) + `LinhaEstatistica`.
5. **Onboarding** (escolha de perfil): cartões com texto longo → `CartaoCapa` + `Ajuda`.
6. **Login** (`components/login-form.tsx`): campos crus e textos → fica para a issue Login v2.
7. **Curador/Programação** (`app/curador`) e **editor de playlist**: listas sem capa e textos longos → `CartaoCapa`, `Ajuda`, `EstadoVazio`.
8. **Biblioteca** e **Explorar** (grades): já têm capa; trocar listas restantes por `CartaoCapa` e vazios por `EstadoVazio`.
9. **Stories** (`story-form`, `story-paineis`): painéis próprios → `PainelInferior`.
10. **Privacidade/Termos**: texto jurídico longo → aceitável; só `Ajuda` nos resumos.
Telas novas (Stories v2, Navegação v2, Login v2, Playlists v2, Configurações) já nascem com estes componentes.

## Qualidade de interface (issue #185, Julio, 2026-11-16)
- [x] Skills `web-design-guidelines` (regras locais), `react-best-practices`, `composition-patterns`; uso no CLAUDE.md (DECISIONS 113).
- [x] axe nos E2E mobile das telas principais, reprovando em serious/critical; violações existentes corrigidas.
- [x] Lighthouse CI como aviso no resumo do CI (app compilado; DECISIONS 114).
- [ ] **Desempenho:** baixar LCP (≈ 3–4 s) e TBT da Home (≈ 0,9 s) para o orçamento; depois (a partir de 2026-11-23) o Lighthouse
  vira bloqueio. Medir na prévia exige o secret de bypass num workflow → entra no PR protegido semanal.

## Geração de imagem fora do Worker (reavaliar)
- 2026-12-04 (#276): as rotas `next/og` (cartões de faixa, story e playlist) foram removidas para o Worker caber em 3 MB;
  `/api/tracks/:id/og`, `/api/stories/:id/cartao` e `/api/playlists/:id/cartao` redirecionam a `public/og.jpg` (imagem da marca).
  Reavaliar gerar imagem fora do Worker (ex.: job no CI ou serviço gratuito) para voltar a ter cartão por conteúdo.
