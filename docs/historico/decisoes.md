# Decisões técnicas — radioOn (texto completo; índice em docs/DECISIONS.md)

Formato: data · decisão · motivo. Mais recente no fim.

## 2026-11-05 · Ciclo 0

1. **Protótipo arquivado em `legacy-vite`.** A main recomeça do zero com
   Next.js; contratos Solidity ficam em `legacy/contracts/` só como referência
   (tokens/NFTs estão fora do MVP).
2. **Next.js 16 (App Router) com Turbopack, pnpm via corepack, Node 24.**
   Versões atuais estáveis; Node 24 é o padrão LTS na Vercel.
3. **Chaves Supabase novas e legadas.** `lib/supabase/env.ts` aceita
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (publishable tem prioridade), e `SUPABASE_SECRET_KEY` ou
   `SUPABASE_SERVICE_ROLE_KEY` no cliente admin. O cliente admin e o server
   importam `server-only` para impedir vazamento ao bundle do browser.
4. **Três clientes Supabase:** `client.ts` (browser, chave pública),
   `server.ts` (RSC/Actions, sessão via cookies, respeita RLS) e `admin.ts`
   (service role, ignora RLS — apenas para pontos, escutas e moderação).
   Proxy de renovação de sessão será adicionado quando houver login.
5. **Escrita restrita ao servidor por desenho de RLS + GRANTs.**
   - `tracks`, `listen_events`, `points_ledger`: sem policies de escrita para
     `anon`/`authenticated`; somente service_role escreve.
   - `profiles`: usuário só pode alterar `display_name` (GRANT por coluna);
     `role` só muda no servidor. Profile criado por trigger em `auth.users`
     sempre como `listener`.
   - `playlists`/`playlist_tracks`: curador gerencia as próprias via RLS;
     só faixas `published` podem ser adicionadas; update só de `position`.
6. **`points_ledger` append-only em três camadas:** sem GRANT de
   update/delete (nem para service_role), triggers que abortam UPDATE/DELETE/
   TRUNCATE, e índice único `(user_id, reason, ref_id)` para idempotência.
7. **Faixa só pode ser `published` com `rights_confirmed = true`** (CHECK).
8. **Testes com `node --test`** (type stripping nativo do Node 24) para não
   adicionar dependências enquanto a suíte é pequena.
9. **`vercel.json` com `regions: ["pdx1"]`** (mais próximo de Supabase
   us-west-2). Mantido JSON em vez de `vercel.ts` para não adicionar
   dependência só por uma chave.
10. **Limite diário de pontos “configurável”** ainda não modelado; será
    definido no ciclo de listen-to-earn (provavelmente variável de ambiente
    lida no servidor).

## 2026-11-05 · Etapa D (conexão e publicação)

11. **Migration aplicada sem `supabase link`.** O Supabase CLI estava sem
    login (access token) no Codespace; o `db push` foi feito com
    `--remote=<db-url>` pelo pooler de sessão
    `aws-1-us-west-2.pooler.supabase.com:5432`, usando a senha do banco
    do `.env.local`. Para rodar `supabase link`, fazer `npx supabase login`.
12. **Projeto Vercel `radioon`** (escopo `juliobalsinis-projects`, Hobby),
    conectado a `juliobalsini/music-web3-platform`; deploy de produção a
    cada push na `main`. `SUPABASE_SERVICE_ROLE_KEY` cadastrada como
    variável sensível; chave publishable cadastrada como
    `NEXT_PUBLIC_SUPABASE_ANON_KEY` (o código aceita os dois formatos).
    `vercel.json` declara `"framework": "nextjs"`: o projeto criado pelo CLI
    veio com preset "Other" e o primeiro deploy falhou procurando `public/`.

## 2026-11-05 · Modo autonomia total

13. **Agente agendado no GitHub Actions** (`autonomo.yml`, 08:00 e 20:00 BRT =
    `0 11,23 * * *` UTC). Claude Code headless com `--dangerously-skip-permissions`
    num runner efêmero; credenciais mínimas e nenhuma de escrita no banco.
14. **PAT do agente = fine-grained do Julio** (não conta-máquina): commits
    autorados pela conta do Julio porque o plano Hobby da Vercel só faz deploy de
    commits de membros. Sem permissão *Workflows* (não altera `.github/`, logo
    não cria workflow para ler secrets) nem *Administration* (não mexe em
    rulesets/secrets/ambientes).
15. **Aprovação das travas por ambiente com revisor** (`travas`), não por review
    de PR: o PR é do mesmo usuário do Julio, então review não distinguiria
    agente de humano; aprovar ambiente exige o login do Julio (o PAT não tem
    *Deployments*). O job verifica que o ambiente tem revisor; se não tiver, falha.
16. **Ruleset na `main`:** exige PR e o check `gate-ok`, sem bypass. Push direto
    do agente na `main` é impossível; o gate mergeia com `GITHUB_TOKEN`.
17. **Scripts de trava rodam da main** (checkout do `base.sha`), nunca do PR.
    Merge por `GITHUB_TOKEN` não dispara `push`, então o gate aciona
    `migracao.yml` por `workflow_dispatch`.
18. **Allowlist de SQL** (`scripts/ci/validar-sql.mjs`) mais estrita que a lista
    pedida em dois pontos, por coerência com as regras invioláveis: tabela nova
    exige `ENABLE ROW LEVEL SECURITY` no mesmo arquivo, e `SECURITY DEFINER` é
    recusado (sem `REVOKE` permitido, a função ficaria exposta via RPC).
    `GRANT`/`REVOKE` vão para revisão humana.
19. **`SUPABASE_DB_URL` como secret de ambiente** (`producao-db`, só branch main),
    não de repositório: nenhum outro workflow nem branch acessa. `migracao.yml`
    não roda `pnpm install` (nenhum código do app executa com a credencial).
20. **`.claude/settings.json` versionado** com hook de Notification → notify.sh,
    ignorado quando `GITHUB_ACTIONS` está definido.
21. **Skill `impeccable` vendorizada** em `.claude/skills/impeccable` (commit
    `687bc38` da `pbakaus/impeccable`, sem alterações) e obrigatória em tarefas de UI.
    SKILL.md revisado: nenhuma instrução acessa secrets ou tokens; o único acesso a
    rede é o launcher `scripts/impeccable`, que baixa um binário do GitHub Releases.
    Ele fica negado em `.claude/settings.json` e a skill roda pelo caminho sem launcher
    (perde `live`/`hooks`/`pin`/`doctor`). Reversível: remover a regra de deny.

## 2026-11-08 · Áudio no Backblaze B2 (substitui o Cloudflare R2)

22. **Backblaze B2 no lugar do R2.** O R2 exige cartão cadastrado mesmo no plano
    gratuito, o que contraria a regra 6 (nenhum serviço que exija plano pago) e expõe
    a conta a cobrança. A conta B2 (e-mail do Julio) não tem cartão e tem os caps de
    gasto em US$ 0: ao estourar a cota, o B2 bloqueia em vez de cobrar. Acesso pela
    API S3-compatível com `@aws-sdk/client-s3`, então o código não fica preso ao
    provedor. Variáveis genéricas `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`,
    `S3_SECRET_ACCESS_KEY`, `S3_BUCKET` (Vercel, só Production; só servidor).
    A coluna `tracks.r2_key` mantém o nome (renomear seria migration destrutiva) e
    passa a significar "chave do objeto no bucket".
23. **Limites diários da conta gratuita** (zeram à meia-noite UTC):
    - 10 GB de armazenamento total;
    - 1 GB/dia de download (≈ 200 reproduções completas de uma faixa de 5 MB);
    - 2.500 transações Class B/dia (download: `GetObject`, `HeadObject` — **cada
      requisição com Range conta uma**);
    - 2.500 transações Class C/dia (listagens e operações de bucket, ex. `ListObjects`);
    - Class A (upload, `PutObject`, delete) é gratuita.
    Ao atingir qualquer limite diário, o bucket recusa as requisições e **o streaming
    para até o dia seguinte**. É o custo aceito de não ter cartão; reavaliar quando
    houver público (B2 pago, ou CDN com cache na frente do bucket).
24. **Player econômico em requisições:** `preload="none"`, nada de pré-carregar a
    próxima faixa, um único `<audio>` reaproveitado, uma URL assinada por faixa
    reusada até perto de expirar (pausa, retomada e seek não pedem URL nova), nenhum
    HEAD/LIST no bucket (metadados vêm do banco) e no máximo 1 nova tentativa em erro
    do bucket, com aviso de "limite diário atingido". Upload limitado a 25 MB por
    arquivo, assinado com `ContentLength`, para preservar os 10 GB.
25. **CORS do bucket** só para `https://radioon-ten.vercel.app` e
    `http://localhost:3000`, operações `s3_put`, `s3_get`, `s3_head`, preflight em
    cache por 1 dia. Aplicado por `scripts/b2-cors.mjs` (API nativa do B2, sem
    dependência), que exige uma chave com `writeBuckets`; a chave do app não deve ter
    essa capability. Prévias da Vercel ficam fora do CORS de propósito (não usam o
    bucket de produção).

## 2026-11-09 · Playlists

26. **Ranking de playlists** = nº de faixas (desempate: mais recente), só públicas e
    não vazias, top 12 na home. Métrica simples e reversível; trocar por escutas
    quando o ciclo 4 existir. Escritas do curador usam o cliente do usuário (RLS),
    nunca service_role. UI seguiu os tokens existentes sem rodar a skill `impeccable`
    por inteiro (telas utilitárias); polimento fica para o ciclo 5.
27. **Heartbeats** a cada 10 s; o servidor mede o tempo (intervalo <5 s ignorado, >20 s
    zera a continuidade). Validação em plpgsql (`listen_beat`) sob lock por usuário.
    Funções sem SECURITY DEFINER (allowlist) e com checagem do papel do JWT
    (`service_role`); anon/authenticated também não têm privilégio nas tabelas.
    Pausar encerra o evento. Limites: 3 válidas/faixa/dia, teto diário de pontos
    (UTC), artista não pontua na própria faixa. Config via env, sem tabela nova.

## 2026-11-09 · Home e métricas

28. **Home "play primeiro":** o botão grande é o `Player` real da faixa publicada mais recente
    (sem faixas, play inativo + "Nenhuma faixa ainda"). Sem pré-carga (decisão 24 mantida).
29. **Métricas básicas** só para o artista, em `/metricas`: escutas válidas e ouvintes únicos
    por faixa, agregados no servidor (service_role restrito às faixas da sessão). Sem tabela
    nova nem métricas públicas; reversível.

## 2026-11-10 · Fase UX

30. **Numeração da fase:** o pedido chamava os itens de g–j, mas g)/f) já existem no CONTEXTO.md;
    a fase usa g2–j2. PRODUCT.md e DESIGN.md foram escritos sem entrevista (execução
    autônoma, ninguém para responder); o que é inferência está rotulado no arquivo. Texto
    sobre laranja passa a ser `night-900` (branco sobre #ff6b35 dá ~2,8:1, abaixo de AA).
31. **Destino pós-login em cookie**, não em query do `emailRedirectTo`: evita depender da
    allowlist de Redirect URLs do Supabase (pendência do Julio) e mantém `safeNext` contra
    open redirect. Reversível; sem migration.

## 2026-11-10 · Autoplanejamento

32. **Autoplanejamento:** `docs/PLANO.md` é a fonte do roadmap. Fila vazia → propor até 5 itens;
    qualidade direto, funcionalidade nova só com "aprovado" do Julio na issue do relatório.
    A regra fica no `CLAUDE.md` fora da seção de travas (que não foi alterada). Itens da fase
    proposta levam as letras k–o.

## 2026-11-10 · Redesenho mobile-first

33. **Identidade do cartão da marca:** marinho `#00112A` + âmbar `#E89A3C` substituem
    `#0f0f23`/`#ff6b35`; texto sobre âmbar é `night-900`. Logo e ícones recortados do cartão
    por `scripts/brand/recortar-logo.mjs` (alfa pela distância ao marinho). Detalhes em DESIGN.md.
34. **Referências do pedido:** o `.png` era o cartão da marca; o `.jpeg` era um print do
    Audius, não o site de 2012. Foi para `public/brand/referencia-audius.jpeg` (não
    `radioon-2012`, para não rotular errado). Inspiração de 2012 (notas e ficha técnica)
    seguiu o texto do pedido; o Julio pode enviar a captura certa.
35. **Player único no layout** (`PlayerProvider`): um `<audio>`, `preload="none"`, URL assinada
    reaproveitada, no máx. 1 nova tentativa, sem pré-busca da próxima faixa (decisão 22 mantida).
    Heartbeat de 10 s igual ao ciclo 4. Mini player e player cheio (`<dialog>`) leem o mesmo estado.
36. **Migration aditiva `20261110000000`:** `tracks` (+`cover_key`, ficha técnica),
    `playlist_tracks.note`, `track_reactions` (curtir/salvar/apoiar; só o servidor escreve),
    `programs` (blocos por hora, fuso de Brasília). Sem DROP/DELETE de dados.
37. **Capa no B2** (`covers/<artista>/<uuid>`, JPG/PNG/WebP ≤ 2 MB), servida por
    `/api/tracks/[id]/capa` (302 para URL assinada de 1 h, cache de 15 min no navegador/CDN)
    para não gastar uma assinatura/requisição por visita (cota diária). Falha da capa não
    impede publicar: a faixa sai sem capa e a arte é gerada do título.
38. **Rádio:** descobertas = ≤ 50 escutas válidas e em playlist pública; em alta = escutas dos
    últimos 7 dias + tendência vs. semana anterior; NOVO < 7 dias; "N ouvindo" = usuários
    distintos com heartbeat nos últimos 3 min (service_role só lê contagens, no servidor).
    "No ar" = rodízio de 10 min na playlist do bloco atual; sem bloco, faixa mais ouvida.
39. **Apoiar artista = gesto gratuito** (reação `support`), sem pagamento (regra 6). Pagamento
    ou token ficam para o Ciclo 6. "Faixa bônus com pontos" ficou como proposta no PLANO.md.
40. **Minha rádio substitui /metricas e /pontos** (redirect 308). Meta diária usa
    `POINTS_DAILY_LIMIT`; dia em UTC, igual ao banco.
41. **Bug "nada toca" (execução 2026-11-10, prioridade máxima).** Causa 1 (certa): `onTimeUpdate`
    lia `e.currentTarget` dentro do updater do `setState` (já `null`), derrubando a página inteira
    na primeira reprodução — nunca fora exercitado com faixas. Causa 2 (provável; sem credencial
    de banco para provar): `carregarRadio` usava embeds (`profiles(...)`) numa única consulta e
    engolia qualquer erro, devolvendo lista vazia. Agora: consultas independentes sem embeds,
    colunas completas → base → service_role (só `status = published`), erros no log do servidor.
    `/api/tracks/[id]/play` segue a mesma regra de leitura.
42. **Catálogo de demonstração** (`lib/radio/demo.ts`): 8 faixas, 2 playlists, 2 programas e
    escutas, mesclados na Rádio só quando `VERCEL_ENV !== "production"` (prévias e testes locais);
    áudio = `public/demo/tom.wav` (8 s, estático, sem B2 e sem cota). Produção nunca vê. Cookie
    `radioon_sem_demo` desliga (E2E do estado vazio). Os E2E de play/mini player/player cheio
    deixaram de ser pulados.
43. **Envio no celular:** `accept` com extensões explícitas; validação por extensão e tipo
    (`lib/storage/formatos.ts`); servidor passou a aceitar `audio/aac` e `audio/wav` (MP4 vai como
    `audio/mp4`). Capa até 15 MB no seletor, redimensionada (≤ 1200 px) e comprimida para WebP
    (≤ 1,5 MB) no aparelho; o limite do servidor segue 2 MB. Progresso por XHR.
44. **Login:** destino padrão após o link = Rádio (`/`), ou o `next`. Tela "link enviado" com
    Gmail/Outlook. "Entrar com Google" via `signInWithOAuth` (server action), exibido só com
    `NEXT_PUBLIC_GOOGLE_LOGIN=1` (evita botão quebrado antes de configurar o provedor).
45. **PWA:** `public/sw.js` (sem cache de páginas/áudio) + manifest com `share_target`
    (POST multipart em `/compartilhar`); o service worker guarda o arquivo no Cache
    `radioon-share-v1` e redireciona a `/enviar`, onde o formulário o recolhe. Sem o SW ativo,
    `/compartilhar` só avisa. Share target funciona no Android/Chrome (iOS não suporta).
46. **Curadoria de playlists (item m):** `playlist_tracks.hidden`/`featured` (booleanos anuláveis, migration
    `20261111000000`; o validador só aceita colunas anuláveis e não aceita GRANT). O usuário autenticado só tem
    UPDATE em `position` (grants do ciclo 0), então nota, ocultar, destacar e reordenar gravam com service_role
    no servidor, **depois** de confirmar pelo RLS do cliente do usuário que a playlist é do curador. Isso também
    corrige `salvarNota`, que dependia de um grant inexistente em `note`. Reordenar troca com a vizinha em 3
    UPDATEs (a unicidade de posição é conferida por instrução no PostgREST). Leituras caem para o select antigo
    se as colunas novas ainda não existirem. Ocultas saem da Rádio e da página pública; destaques aparecem no topo.
47. **Ranking de playlists por escutas (item n; substitui a decisão 26):** pontuação = escutas válidas dos
    últimos 7 dias nas faixas da playlist (`rankingPlaylistsPorEscutas`, reaproveita as escutas já lidas pela
    Rádio); empate → mais faixas, depois mais recente. Sem escutas, cai no critério antigo.

## 2026-11-11 · Acesso sem atrito (instrução do Julio)

48. **Visitante ouve sem entrar, com sessão anônima do Supabase.** `/api/listen/start` cria a sessão
    (`signInAnonymously`) só depois de confirmar que a faixa existe e está publicada; sem o recurso ligado
    no painel, responde 401 e o áudio segue sem pontos. `getSessionRole()` passou a devolver `null` para
    anônimo (enviar, curador, onboarding, publicar continuam exigindo conta); `getSessaoAny()` é usado em
    escuta, reações e Minha rádio. Sem migration: RLS/trigger do ciclo 0 já criam o perfil `listener`.
49. **Teto de pontos do anônimo:** `POINTS_ANON_DAILY_LIMIT` (padrão 50, nunca acima de `POINTS_DAILY_LIMIT`),
    passado como `p_daily_limit` ao `listen_beat` existente; limite por faixa (3x) e 30 s contínuos iguais.
50. **Vínculo ao entrar:** e-mail → `updateUser({email})` (mesmo id, pontos preservados); Google →
    `linkIdentity` (exige "manual linking"). Se o e-mail já tem conta ou o vínculo falha, cai no login normal
    (a sessão anônima é substituída; os pontos anônimos não migram: `points_ledger` é append-only).
51. **`/privacidade` e `/termos`** públicas (LGPD), rodapé global e aviso no login.
52. **Auditoria para anônimos (item s).** Anonymous Sign-Ins usam o papel `authenticated` com `is_anonymous=true`
    no JWT. Migration aditiva `20261111010000_bloqueio_anonimos.sql`: policies **RESTRICTIVE** (AND com as
    permissivas) negando INSERT/UPDATE/DELETE a anônimos em `profiles`, `tracks`, `playlists`, `playlist_tracks`
    e `programs`. Escuta, pontos e reações seguem só pelo servidor (service_role ignora RLS), sem policy de
    escrita para nenhum cliente. Restritiva em vez de editar as policies existentes: migrations existentes são
    protegidas e a restritiva vale mesmo se uma permissiva ou grant futuro abrir a escrita.
53. **Reação "apoiar" exige conta** (anônimo recebe 401 → UI pede login); curtir/salvar valem para anônimo
    (uma linha por faixa/tipo, sem abuso de volume).
54. **Testes de RLS rodam num Postgres real** via `@electric-sql/pglite` (devDependency gratuita, WASM): as
    migrations reais, com papéis/`auth.jwt()` do Supabase emulados. Prova também a escuta/teto do anônimo com
    `listen_start`/`listen_beat` reais. Teste estático trava as rotas de escrita em `getSessionRole()`.

## 2026-11-11 · Plano aprovado: Fases A, B e C

55. **Rádio no cliente:** filtros e abas por estado local (`replaceState` só guarda o ponto de partida); gesto de
    arrastar com limiar (`direcaoDoGesto`). Playlisters saiu da Rádio para o Explorar.
56. **Capa gerada em SVG** (`capa-svg.ts`, fonte única para a página e o Open Graph): par de cores HSL do hash do
    título, textura, anéis e glifo; o rótulo do vinil reaproveita `Capa`. Foge da paleta marinho/âmbar de propósito,
    para as faixas serem distintas (pedido do Julio).
57. **Rádio radioOn:** fluxo = novidades + menos ouvidas + mais curtidas (curtidas globais), intercalado e sem repetir;
    `tocar(..., continuo)` volta ao início no fim da fila. Programa do horário continua tendo precedência no No ar.
58. **Open Graph:** `/api/tracks/[id]/og` (1200x630, `next/og`) em vez de `opengraph-image`, para ter URL fixa e
    reaproveitar no compartilhar nativo com arquivo (`navigator.canShare`).
59. **Gênero/clima:** colunas opcionais; clima com CHECK no banco, gênero com lista fixa validada no app.
60. **Playlist para qualquer conta:** policy permissiva nova; a restritiva de anônimos (decisão 52) continua valendo.
    Programação por horário segue só para o papel curator.
61. **Álbum/EP:** tabela `albums` (escrita só pelo servidor), `tracks.album_id/track_no`; uma capa para todas as faixas
    (mesmo `cover_key`); cada faixa é publicada separadamente (visível ao publicar).
62. **Stories:** `stories` e `story_reports` com RLS; escrita só no servidor (papel artist/curator ou
    `PLATFORM_STORY_IDS`). Trecho de 15 s usa `<audio>` próprio (não gera escuta/pontos). Sem DELETE: o story "expira"
    por data (7 dias na home, depois só no perfil). Ocultação automática com 3 denunciantes distintos, feita no app
    (SECURITY DEFINER não passa na allowlist de migrations).

## 2026-11-12 · Redesenho da Home (instrução do Julio)

63. **Perfil oficial radioOn é virtual:** não há usuário no Auth, e migration não pode criar um (allowlist). Ids fixos em
    `lib/radio/home.ts` (`PLATAFORMA_ID`, `STORY_BOAS_VINDAS_ID`); sem escrita no banco. O story de boas-vindas é
    injetado em `carregarStories` com data de agora (nunca vira arquivo), sem botão Denunciar. Nenhuma migration nova.
64. **Seleção radioOn é calculada, não gravada:** ids `radioon-novidades|genero-<id>|clima-<id>`, recalculados a cada
    leitura (atualizam sozinhas). Gênero exige ≥3 faixas; clima ≥1; Novidades da semana cai nas 10 mais recentes se a
    semana estiver vazia. Página `/playlist/radioon-…`; o dono aponta para `/perfil/<PLATAFORMA_ID>`.
65. **Clima do horário (Brasília):** Madrugada 0–5h; Pista sex/sáb 21h+; Domingo aos domingos; Foco 6–11h; Estrada
    17–20h; Chuva nos demais horários. Prioridade nesta ordem. Sem faixas do clima → Chuva → recentes.
66. **"N ouvindo" inclui o próprio ouvinte** (`totalOuvindo`): ouvintes ativos sem contar a sessão atual + 1; nunca "No ar" só.
67. **(revisada em 2026-11-12, 2ª instrução do Julio)** A Home segue sem busca (é do Explorar), mas **volta com os filtros**
    Tudo · Faixas · Álbuns · Playlists · Stories, cada um uma visão própria (não um recorte da Home): troca instantânea
    (visões abertas ficam montadas, só escondidas) e rolagem própria por filtro; chips fixos no topo. "Álbuns e EPs" saiu do
    fim da Home e vive no filtro Álbuns. A Home tem cabeçalho próprio (`role="banner"`); o global some em `/`.
68. **Continue ouvindo no aparelho (localStorage):** guarda faixa, posição exata e visitas a playlists, álbuns e perfis;
    o servidor só completa com faixas ouvidas pela conta (sem posição). Grade 2×3 de até 6 itens, oculta com menos de 2.
    Não toca em pontos nem validação de escuta. Trade-off: não sincroniza entre aparelhos. Filtro Playlists: Seleção radioOn
    primeiro, depois as dos playlisters (capa da 1ª faixa); "Criar playlist" leva a `/curador` (o proxy pede login).

## 2026-11-12 · Entrega de áudio econômica (instrução do Julio; issue #78)

69. **Vestígio de Cloudflare/R2:** só documental (decisão 22: o R2 saiu por exigir cartão, regra 6). Nenhum `wrangler.toml`,
    dependência, variável ou código de R2 existia; `tracks.r2_key` mantém o nome só por compatibilidade. Nada a remover.
    Workers + KV no plano gratuito não pedem cartão e o Worker **não é armazenamento**: o B2 segue sendo o único.
70. **AAC 192 kbps só para origens sem perda ou lossy ≥ 256 kbps** (taxa original até 48 kHz, sem filtro). Lossy < 256 kbps
    não é recodificada (remux para .m4a só se já for AAC); codec ou bitrate desconhecido mantém o original. Original nunca é
    apagado. Regra em `lib/audio/transcode.ts` (testada); execução em `scripts/transcodificar.mjs`.
71. **Loudness aplicada no player, nunca no arquivo.** O ffmpeg só mede (ebur128 → `loudness_lufs`). O player leva a faixa a
    −14 LUFS com ganho máx. +6 dB e um limitador (compressor) contra clipping; Ajustes › "Normalizar volume" (ligado por
    padrão, por aparelho). Web Audio só quando a origem é o proxy (responde CORS); em URL assinada do B2 (sem CORS de leitura)
    o `crossOrigin` derrubaria a faixa, então ali só há atenuação via `volume`.
72. **Migration aditiva sem UPDATE:** a allowlist não aceita backfill. `transcode_status` nulo = pendente (o transcodificador
    consulta NULL ou `pending`), o que marca todas as faixas existentes sem escrita em massa. Lotes: `LOTE_MAX` (15) e
    `LOTE_MAX_MB` (250) por execução de 30 min, cada download de original = 1 Classe B.
73. **Proxy `workers.dev` com cache em KV** (`workers/audio-proxy`): 1 GET completo ao B2 no primeiro acesso, KV com TTL 7 dias
    (≤ 25 MB, total < 900 MB), Range fatiado do KV (206), prefixos fixos, CORS só produção e prévias. Chave B2 **somente
    leitura** dedicada ao Worker. A partir de 80% das escritas ou leituras diárias do KV serve direto do B2. Leituras são
    estimadas por amostragem (contar cada uma gastaria a cota de escritas); exatas só no painel da Cloudflare (Fase C).
74. **`NEXT_PUBLIC_AUDIO_BASE_URL`:** com ela, `signPlayback`/`signCover` devolvem `<base>/a/<chave>` (sem assinatura); sem ela,
    URL assinada do B2 como hoje. O app nunca lista o bucket.
75. **Workflows** (substituída pela 78: saíram de `docs/propostas/` para `.github/workflows/` no PR #81; o PAT do agente não tem *Workflows* e `.github/**` é
    protegido). O transcodificador precisa de uma chave B2 de **escrita restrita a `audio/stream/`**, inexistente entre os
    secrets; o agente não cria credenciais nem toca nas de escrita existentes.
76. **Licença proprietária (2026-11-12, aprovada pelo Julio):** o `LICENSE` MIT (2025) foi substituído por
    "Copyright (c) 2026 Julio Balsini. All rights reserved." — código público só para consulta; uso, cópia, modificação
    ou distribuição exigem autorização escrita. `package.json` ganhou `"license": "UNLICENSED"` (valor npm para "sem
    licença de uso") e o README tem seção "License". Motivo: o repositório é vitrine de um produto, não projeto aberto.
    Exceção deliberada: `.claude/skills/impeccable/` (LICENSE Apache-2.0 e NOTICE com a licença MIT original) é código
    de terceiros, protegido, e mantém as licenças de origem.
77. **Vitrine:** README em inglês com resumo em pt-BR; `metadataBase` usa a URL de produção fixa
    `https://radioon-ten.vercel.app` na Vercel (antes dependia de `VERCEL_PROJECT_PRODUCTION_URL`). Não havia referência
    literal a `music-web3-platform.vercel.app` no repositório.
78. **Causa real do bloqueio em `.github/**` (2026-11-12):** o `actions/checkout` do `autonomo.yml` usa `token: AGENT_GH_TOKEN`
    (PAT), então o git empurra com o PAT, não com o GITHUB_TOKEN. O PAT antigo não tinha *Workflows*; o atual tem: um push de
    teste em `.github/workflows/` foi aceito (branch descartada). O ruleset `main-protecao` só protege a `main` (PR + gate-ok),
    não bloqueia branches. Logo, PRs em `.github/**` funcionam e esperam só a trava `travas`. O PAT **não** lê alertas de
    Dependabot, CodeQL nem secret scanning (403): falta *Dependabot alerts / Code scanning alerts / Secret scanning alerts: Read*.
79. **Autonomia de planejamento e segurança** (regras no CLAUDE.md): aprovação por "aprovado <itens>"; sem aprovação só
    segurança baixa, dependências verdes, testes instáveis e docs. Dependabot patch/minor com gate verde pode ser
    mergeado, major vira proposta. Não criamos `codeql.yml`. Dependabot PRs não recebem os secrets de Actions (E2E da prévia
    precisa de `VERCEL_AUTOMATION_BYPASS_SECRET`): o Julio deve copiá-lo para *Dependabot secrets* ou o agente valida e
    mergeia manualmente após rodar o gate localmente (decisão do relatório).
80. **Auditoria de segurança:** `scripts/auditoria-seguranca.mjs` (estática, sem rede, sem imprimir valores). Roda na 1ª execução
    da semana (sem workflow novo). Headers: HSTS, nosniff, Referrer-Policy, Permissions-Policy e CSP mínima
    (`frame-ancestors/base-uri/object-src`); `form-action` ficou de fora porque o Chrome o aplica nos redirecionamentos do
    login (Google). CSP completa com nonces fica como proposta. Worker de áudio ganhou `nosniff`.
81. **Teste visual mobile:** projetos Playwright `iphone` (viewport/UA iPhone 14, Chromium) e `android` (Pixel 7) só para
    `e2e/mobile-visual.spec.ts`; screenshots anexados ao relatório HTML do Playwright (artefato do gate). O iPhone não é WebKit
    real (o gate instala só Chromium).
82. **URL do Worker como padrão no código (2026-11-12):** `https://radioon-audio.radioon.workers.dev` (pública, registrada pelo
    `worker-deploy`) é o padrão em `lib/audio/base-url.ts`; `NEXT_PUBLIC_AUDIO_BASE_URL` sobrescreve e o valor `off` volta às URLs
    assinadas do B2. Nada a configurar na Vercel. Reversível: trocar o padrão ou definir `off`.
83. **Rollback do proxy por padrão (2026-11-12):** minutos após a decisão 82, o Worker respondia 503 (`B2_ENDPOINT` vazio no
    `worker-deploy`), o que quebraria a reprodução em produção. `PROXY_LIGADO_POR_PADRAO = false` em `lib/audio/base-url.ts`
    devolve o app às URLs assinadas do B2; a URL padrão fica no código. Religar (true) só após o Worker responder 200/206.
84. **Proxy restrito e transcodificar sem secret novo (2026-11-12, issue #101):** o proxy só serve `audio/stream/`, `covers/` e
    `stories/` (`urlDoProxy` e `ALLOWED_PREFIXES`); originais em `tracks/` só por URL assinada. `transcodificar.mjs` usa
    `SUPABASE_DB_URL` (conexão do `migracao`, via `pg`, só `UPDATE` em colunas de transcode de `tracks`) em vez de
    `SUPABASE_SECRET_KEY`. Regra permanente no CLAUDE.md: endurecimento próprio sem ampliar acesso é risco baixo; antes de pedir
    secret, checar se um existente resolve. Reversível por PR.
85. **Verificação de segurança dos workflows no gate (2026-11-12, issue #102):** `scripts/ci/verificar-workflows.mjs` (sem
    dependências; regex/linhas) roda no job `workflows` do gate, com o script da main e os workflows do PR. Regras R1 (autor
    `juliobalsini` no `if` de job em `issues`/`issue_comment`), R2 (nada de título/corpo/comentário/head_ref em `run:`/`script:`),
    R3 (sem `pull_request_target`, `write-all` ou `cancel-in-progress` em fluxo que espera aprovação). Exceção deliberada em R3:
    workflow só de `pull_request` (o próprio `gate.yml`), pois novo commit invalida a aprovação anterior. `aprovacao`,
    `avisar-travas`, `gate-ok` e `merge` dependem do job: a trava só é pedida depois que ele passa. Bootstrap: se a main ainda não
    tem o script, o job usa o do PR (aviso); some após o merge. Falha por dúvida de parsing é preferível a passar em falso.
86. **worker-deploy deriva o endpoint do B2** (`scripts/ci/derivar-env.sh`, valores públicos) antes de gravar os secrets do Worker e passa a
    falhar se algum vier vazio (antes gravava vazio em silêncio e o Worker respondia 503). Arquivo protegido (`.github/**`): PR próprio, trava.
87. **Stories v2 (issue #113, 2026-11-13):** visualizador em tela cheia único (`components/visualizador-stories.tsx`, `<dialog>` modal que cobre
    cabeçalho, player e navegação) usado por círculos da home, grade Rádio > Stories, linha do Explorar e `/story/[id]`. Regras puras em
    `lib/stories/viewer.ts` (duração 5 s texto / trecho ≤ 15 s com música, gestos, ordem radioOn → não vistos → vistos, "há N h"). "Visto" fica em
    `localStorage` (anel cinza) e, no servidor, em `story_views` por usuário ou sessão anônima (sessão anônima criada sob demanda, como na escuta).
    Setas visíveis removidas; controles "Story anterior/Próximo story" ficam só para teclado e leitor de tela (`sr-only`) e setas ←/→.
    "Apagar" do dono é `deleted_at` (sem DELETE; policy restritiva esconde de todos). Duas migrations aditivas (`20261113000000`, `20261113010000`),
    ambas dentro da allowlist (`validar-sql.mjs`). Os dois commits (fase 1 e fase 2) seguem no mesmo PR porque a barra inferior da fase 1 já tem os
    controles de curtir/comentar.
88. **Interação nos stories (fase 2):** curtir = 1 por usuário ou sessão anônima (PK + RLS "só como si mesmo"); comentar = só contas, ≤ 140
    caracteres, reações (🔥 😍 👏 🎶 🎧 😮) e figurinhas próprias (No repeat, Que solo, Hino, Arrepiou) validadas no servidor, sem GIFs nem serviços
    externos. Moderação: filtro básico de palavras ofensivas (`lib/stories/moderacao.ts`), limite de 5 comentários/min por **trigger** (a policy não
    pode ler a própria tabela: recursão), denúncia de comentário só de contas e 3 denunciantes distintos ocultam (`hidden`, reversão só pelo Julio),
    dono apaga comentários do próprio story (`deleted_at`). Visualizações/curtidas/comentários aparecem ao dono no menu ⋯ (`/estatisticas`, via RLS).
    Mensagem direta e story com foto/vídeo ficam como pós-beta no PLANO.md (não implementados).

## 89. Navegação e conta v2 — fatia 1 (issue #116)
Topo só com logo (+30%) e ☰; "Entrar", selo "No ar" e rodapé saíram (links legais na gaveta; login mantém só o aceite).
Gaveta lateral (visitante: Crie sua conta, Google primeiro; logado: perfil, pontos, Meus envios, Enviar, Configurações, Privacidade, Termos, Sair).
Barra inferior: Rádio, Explorar, Biblioteca (`/biblioteca`); `/meus-envios` lista faixas, álbuns, playlists e stories (somente leitura nesta fatia).
"Player On" substitui "Rádio radioOn"; "Ao vivo · N ouvindo" só com N ≥ 10. Marca no feminino ("na radioOn"). Logo: client-side com prefetch; na Home rola ao topo.
Fatias seguintes (migrations aditivas): seguir, exclusão lógica, configurações/conta, login contextual, compartilhar com Simple Icons, RLS.

90. **Ícones de compartilhar (issue #116, item 9):** caminhos SVG do Simple Icons (CC0) copiados para `lib/stories/icones-redes.ts`, sem nova dependência. LinkedIn vem da v13 (removido das versões novas por marca). Painel de stories trocou as siglas pelos ícones.

91. **Playlists v2, fatia 1 (issue #122):** rascunho = `is_public=false` + `published_at` nulo (a RLS existente já o esconde de quem não é dono); migration aditiva `20261113020000`
    (`description`, `published_at`, `cover_path`, `create_key` + índice único por conta, tabela `playlist_saves` com RLS própria e bloqueio de anônimo). Criação idempotente: a
    chave nasce com a tela e o índice único barra toque repetido. Publicar exige ≥ 5 faixas (validado no servidor). Contagem de salvamentos lida só no servidor (número, nunca quem salvou).
    `/curador` virou só "Programação" (curadores); lista/criação de playlists saiu e as do usuário ficam na Biblioteca (rascunhos marcados). Barra inferior: Rádio, Explorar, Biblioteca, Criar
    (painel: Playlist, Story, Enviar música). Painel de compartilhar virou genérico (`PainelCompartilharAlvo`), usado também por playlists (cartão 9:16 em `/api/playlists/[id]/cartao`).
    Não apagamos dados existentes (as 3 "Jazz independente" seguem; o dono remove pelo menu ⋯).
92. **Base visual e envios (issue #124):** (a) ícones `any`/`maskable` separados, ambos dentro do círculo de 80% (o script de ícones falha se sair) e abertura interna com o mesmo marinho e proporção do ícone;
    (b) envio idempotente: `tracks.upload_key` (índice único por artista) + trava síncrona no formulário; causa dos duplicados e travados = linha `processing` criada antes do PUT, e cada nova tentativa/toque criava outra;
    (c) estado terminal `failed` + `failure_reason` (migration aditiva `20261113030000`); `/meus-envios` reconcilia as `processing` com > 15 min (1 HEAD por faixa, máx. 10): arquivo no bucket → publica, ausente → `failed` com motivo.
    Nada é apagado; o usuário remove duplicatas pelo menu. Álbum/EP segue sem chave (só a trava de toque repetido). (d) Design system em `components/ds/` com tokens `--ds-*` (tema claro e destaque prontos para Configurações).

93. **Proxy de áudio religado (issue #101, 2026-11-14):** após o #110, o `worker-deploy` (run 43617896549) publicou o Worker com as chaves
    B2 de leitura. Validação em `https://radioon-audio.radioon.workers.dev/a/audio/stream/<id>.m4a`: 200 (`audio/mp4`, 4.174.638 bytes),
    206 em `bytes=0-1023` e no fim do arquivo, MISS → HIT no KV, CORS para produção e prévias, `tracks/` e chave inexistente → 404.
    `PROXY_LIGADO_POR_PADRAO = true` (só `audio/stream/`, `covers/`, `stories/`; originais seguem por URL assinada). Medição: KV HIT com
    `Server-Timing kv;dur` 10–21 ms (tempo de parede, inclui a espera do KV, que não conta como CPU no plano gratuito; CPU real só no painel
    da Cloudflare, sem token local), total 57–104 ms do runner. Transcodificação: 2 faixas ok (aac192, −19,3 LUFS, 6,8 → 4,2 MB, −39%);
    3 faixas falham com "Key not found" (original ausente no bucket, 3/3 tentativas, não voltam a ser tentadas). Reversão: `false` aqui ou
    `NEXT_PUBLIC_AUDIO_BASE_URL=off`.
94. **Modelo operacional v2 (issue #103, 2026-11-14):** (a) R4 em `verificar-workflows.mjs`: o gate reprova qualquer alteração
    do bloco TRAVAS do CLAUDE.md (linha a linha, ignorando linhas vazias e espaços finais); só o Julio o edita, direto na `main`.
    O bloco foi reduzido às travas; as regras operacionais (aprovação, segurança contínua, fila, caixa de entrada, modelo v2)
    saíram dele. (b) Escopo da trava (`scripts/ci/travas.mjs`): bloco TRAVAS, `gate.yml`, `autonomo.yml` e, além do pedido,
    `migracao.yml` (aplica SQL na produção: mudar um passo dele contornaria a allowlist), `scripts/ci/**` (lógica do próprio
    gate) e `.claude/settings*.json` (hooks rodam comandos no Codespace) — na dúvida, a opção mais segura. Nos demais
    workflows só travam mudanças de permissions/secrets/environment/tokens, workflow sem `permissions:` no topo, e workflow
    novo/removido que use secrets (novo com `permissions` só de leitura passa). `notify.sh`, `dependabot.yml`,
    `supabase/config.toml` e skills deixam de ser protegidos. (c) Encadeamento: o agente cria `$RUNNER_TEMP/encadear`; o
    `autonomo.yml` dispara `workflow_dispatch` com `encadeada=true` (cuja guarda espera até 10 min a anterior terminar), até o
    teto do CLAUDE.md (6/dia, contando toda execução manual/encadeada do dia em Brasília). (d) Canal único: `notify.sh resumo`
    comenta na issue `sprint` aberta como github-actions[bot] (gera e-mail ao Julio, autor da issue); sem Sprint, abre issue de
    relatório. (e) Label `feedback` dispara o agente (mesma checagem de autor). (f) Issue "Sessão manual" única (label
    `sessao-manual`).
    (g) Autocorreção do Dependabot: o gate decide o caminho do E2E pelo autor do PR (`pull_request.user.login`), não por
    `github.actor` — atualizar o branch pela conta do Julio levava o PR do Dependabot à prévia da Vercel (branch longo demais).
95. **Seguir perfis (issue #116, item 4 e parte do 11, 2026-11-14):** tabela `follows` (migration aditiva `20261114000000`), chave
    (seguidor, seguido), sem seguir a si mesmo. RLS: só conta segue (restritiva barra a sessão anônima), como si mesma; cada um
    vê quem segue e quem o segue (terceiros e visitantes não veem; contagem pública, se vier, pelo servidor); deixar de seguir só
    o próprio; sem update. Botão Seguir/Seguindo no perfil (exceto o próprio e o oficial; resposta imediata com `useFormStatus`);
    visitante é levado ao login e volta ao perfil (base do login contextual, item 5). `/seguindo` na gaveta, com `CartaoCapa`,
    `EstadoVazio` e `Esqueleto`. Testes de RLS no PGlite e E2E do visitante.
96. **Logo rápida (issue #116, item 2, 2026-11-14):** diagnóstico: a logo já navegava no cliente com prefetch e rolava ao topo na
    Home; a espera vinha dos dados, porque cada visita à Home (e a cada outra tela que usa `carregarRadio`) refazia ~8 consultas ao
    Supabase, incluindo até 20 mil escutas, e o carregamento mostrava só um círculo. Correções: (a) `catalogoPublico()` com
    `"use cache"` (60 s, `stale` 30 s, `expire` 10 min, tag `catalogo`), lido com cliente sem cookies (papel anônimo; as tabelas já
    têm leitura pública) e service_role só para contagens; dados por usuário (quem sou eu, demo, histórico) ficam fora do cache;
    (b) `catalogoMudou()` (`revalidateTag(..., { expire: 0 })`) ao publicar faixa, criar álbum, editar playlist/programa e escolher perfil,
    então quem publica vê na hora (reconciliação de envios roda na renderização e não invalida; espera até 60 s);
    (c) `experimental.staleTimes.dynamic = 30`: voltar à Home em até 30 s reaproveita a página no cliente; (d) `EsqueletoRadio`
    com a silhueta da Home no lugar do círculo. Medição: produção antes (runner do GitHub, EUA) TTFB ~100 ms e total 320–400 ms
    quente, 2,8 s frio; depois: ver o relatório do dia. "Ao vivo · N ouvindo" passa a ter até 60 s de atraso (aceitável).
97. **Login contextual (issue #116, item 5, 2026-11-14):** `LoginContextualProvider` (montado no layout) abre um `PainelInferior`
    "Entre para continuar" com o `LoginForm` (Google primeiro) e o aceite legal, em vez de trocar de tela. O destino pós-login vai no
    mesmo cookie httpOnly de antes (`next` validado por `safeNext`), então a pessoa volta ao ponto de origem (tela atual, perfil ou
    story; para Criar playlist/Story/Enviar música, direto à tela pedida). Abre sozinho em: curtir/salvar/apoiar no player (401),
    comentar e denunciar story (401), Seguir no perfil, Criar → Playlist/Story/Enviar música, "Criar playlist" e "Enviar primeira
    faixa". O cliente sabe se há conta lendo a sessão do cookie local (`getSession`, sem ida à rede; sessão anônima conta como
    visitante); isso só decide **abrir o painel** — o acesso continua decidido no servidor (as páginas e ações seguem redirecionando
    ao `/login` como reserva, por exemplo antes da hidratação). A tela `/login` continua existindo para links diretos e erros.
98. **Meus envios: editar, apagar lógico e desfazer por 30 dias (issue #116, item 7 e parte do 11, 2026-11-15):** migration aditiva
    `20261115000000` com `deleted_at` em `tracks`, `albums` e `playlists` (stories já tinham) e policies **restritivas** de leitura
    `deleted_at is null` para `anon` e `authenticated`: o item some na hora de todas as listagens e das playlists alheias (o join com a
    faixa apagada volta vazio e a tela já o descarta), inclusive para o dono nas leituras comuns. Escrita (apagar, desfazer, renomear)
    só no servidor (`lib/envios/apagar.ts`, service_role), com o dono vindo da sessão (`getSessionRole`, anônimo recusado) e sempre no
    filtro da escrita; nenhum cliente marca ou limpa `deleted_at` (testado no PGlite, inclusive sessão anônima). Leituras com service_role
    de faixa publicada (play, escuta, reação, story, catálogo de reserva) repetem o filtro. Álbum apagado leva as faixas dele com a mesma
    data, e o desfazer devolve exatamente essas. Desfazer só dentro de 30 dias (o servidor confere o prazo); a lista "Apagados" em Meus
    envios vem do servidor. Apagar playlist deixou de ser `DELETE` (agora lógico). Editar: faixa/álbum por título (painel inferior),
    playlist pelo editor existente; story não tem edição (some em 7 dias). Remoção física de linhas e arquivos no B2 após 30 dias é
    **pós-beta** (PLANO.md): exige aprovação do Julio e a trava de escrita destrutiva.
99. **Configurações, fatia 1 (issue #125 item 5 e #116 itens 8 e 11, 2026-11-15):** a #125 declara que substitui o item 8 da #116; esta
    fatia entrega a parte do 8 e começa o 5 da #125, e a #116 fecha. (a) Preferências `normalizar`, `continua`, `somStories`, `economia`,
    `perfilPublico`, `mostrarOuvindo` em `lib/preferencias/` (regras puras com saneamento: só chaves conhecidas e booleanas). Aparelho:
    `localStorage` `radioon:prefs` (a chave antiga `radioon:normalizar` é lida como reserva). Conta: tabela nova `user_settings`
    (migration aditiva `20261115010000`), RLS só de leitura própria, **nenhuma escrita pelo cliente** (o servidor grava com service_role, dono
    vindo de `getSessionRole`; sessão anônima fica só no aparelho). A gaveta (montada em todas as telas) aplica no aparelho as preferências
    da conta; a conta vence. (b) Efeitos: reprodução contínua desligada para ao fim da faixa; sem "Som nos stories" ou com economia, o
    story abre sem som; com economia, o áudio do story só é baixado quando a pessoa liga o som e o próximo story não é pré-carregado (o
    player principal já não pré-busca a próxima faixa, decisão 22). Perfil privado: quem visita `/perfil/[id]` vê só o nome e "Perfil
    privado"; as faixas e playlists publicadas continuam no catálogo (o conteúdo é público por natureza). "Mostrar o que estou ouvindo":
    hoje nenhuma tela mostra o que alguém ouve (o "N ouvindo" é contagem anônima); a escolha fica salva para a tela que vier.
    (c) Conta: nome (coluna `display_name`, que o dono já podia trocar pela RLS), e-mail (`auth.updateUser`; o Supabase confirma por link no
    endereço novo), foto da conta Google (foto própria com recorte fica para a fatia de `covers/`). (d) **Excluir conta:** confirmação dupla
    (aviso → digitar EXCLUIR, conferido de novo no servidor); exclusão lógica, sem DELETE: 1) login anonimizado pela API admin (e-mail
    `excluida-<id>@radioon.invalid`, metadados limpos, acesso bloqueado por `ban_duration`); se falhar, nada mais muda; 2) `deleted_at` em
    faixas, álbuns, playlists e stories (somem para todos pelas policies restritivas da decisão 98); 3) perfil "Conta excluída" com
    `profiles.deleted_at` (o cliente não grava a coluna: grant só de `display_name`) e preferências privadas; 4) sessão encerrada. Pontos
    (append-only) e escutas ficam, sem dado pessoal; seguidores deixam de ver a conta em Seguindo. `auth.identities` ainda guarda o e-mail do
    Google até a remoção física, que é **pós-beta** (PLANO.md; escrita destrutiva, só com aprovação e trava).
100. **Uso do agente distribuído ao longo do dia (issue #153, 2026-11-15):** o encadeamento esgotou o limite de 5 h do plano
    (run 43667460025: "You've hit your 5-hour limit"; Opus e Sonnet compartilham o limite). (a) Agendamento a cada 4 h
    (`0 3,7,11,15,19,23 * * *`). (b) No máximo 2 execuções seguidas: a execução com `encadeada=true` não encadeia outra (o teto
    diário de 6 continua). (c) A saída do CLI vai também para um arquivo; se a execução falhar e a saída tiver "hit your … limit"
    ou "usage limit reached", o passo termina com sucesso (sem "Alertar falha", logo sem issue nem e-mail), escreve uma linha no
    resumo do workflow e uma anotação `limite-de-uso` com o horário e a retomada. Como o workflow não comita na `main`, quem
    registra no CONTEXTO.md é a execução seguinte, via `scripts/limites-de-uso.sh` (lê as anotações), que também dá a linha
    do resumo diário. (d) O fallback Opus→Sonnet da decisão da #130 ficou: se o Sonnet também bater no limite, encerra igual.
    (e) PR protegido aberto num domingo: vale como o PR protegido semanal da semana de 2026-11-16 (as demais alterações
    protegidas da semana entram nele), por ser `urgente` e evitar alertas falsos. A #152 (alerta por limite) foi fechada.
101. **Stories reposicionados e story de bio automático (issue #156, 2026-11-15; a 100 está no PR #154):** (a) Home sem os círculos de
    stories e sem o filtro "Stories": Player On é o primeiro bloco, depois Agora combina, Seleção radioOn e **Artistas para conhecer**,
    que virou uma linha de cards verticais (o mesmo card dos stories). Nenhum story postado aparece na Home, exceto: o de boas-vindas da
    radioOn como 1º card para visitante sem conta que ainda não o viu, e os stories dos últimos 7 dias de artistas que a pessoa segue
    (1º lugar, anel âmbar e selo "Novo"; abrem os stories postados e a bio do artista não se repete). Sem nenhum artista com bio, a
    seção mostra a lista simples de antes. (b) **Story de bio é virtual:** derivado a cada leitura (`lib/stories/bio.ts`), sem linha no
    banco nem tabela nova — "regenerar" é automático. Exige foto, nome e ≥ 1 faixa publicada; mostra foto, nome, gênero principal (o
    mais frequente), a frase e 15 s (a partir de 30 s, ajustado à duração) da faixa mais ouvida (empate/sem escutas: a mais recente),
    com Ouvir e Seguir; sem comentar/curtir/compartilhar/menu (é o próprio perfil). O id (`bio-<artista>-<hash de foto, frase, faixa>`)
    muda quando algo muda, então volta a contar como não visto; visto = 1ª visualização (mesmo `localStorage` dos stories). Não expira.
    (c) Migration aditiva `20261115020000`: `profiles.bio` (≤ 140) e `profiles.avatar_url` (só `https://`), leitura pública como o
    resto do perfil; **nenhum cliente grava** (o grant de update segue só em `display_name`; testado no PGlite, inclusive anônimo). O
    servidor grava em Configurações → Perfil de artista (só `role = artist`); a foto vem da conta Google lida no servidor e só é aceita
    de `*.googleusercontent.com` (nunca um valor do cliente). Foto própria com recorte segue para a fatia `covers/` da #125. (d) Ocultar:
    preferência `storyBio` (Privacidade, só artistas); perfil privado também oculta. Lidas pelo servidor com service_role (sem ela, nas
    prévias, ninguém oculto, como em `perfilEhPublico`). Excluir conta limpa bio e foto. (e) Explorar: seção Stories abaixo da busca na
    ordem postados de quem sigo → postados recentes (radioOn primeiro) → bios não vistas → bios vistas. (f) E2E: o cookie de teste
    `radioon_demo_segue` (só fora de produção e só com ids da demonstração) simula "sigo este artista", já que o E2E não tem login.
102. **Login v2, fatia 1 — código de 6 dígitos (issue #120, 2026-11-15):** (a) Novo fluxo e-mail → "Receber código" → campo único
    (`inputmode="numeric"`, `autocomplete="one-time-code"`, aceita colar com espaço/traço, verifica sozinho ao completar 6 dígitos,
    "Reenviar" após 60 s pelo relógio do aparelho, "Trocar e-mail", erros curtos para errado/expirado/excesso). `signInWithOtp` sem
    `emailRedirectTo` + `verifyOtp` no servidor (server actions); sessão anônima vira conta por `updateUser({ email })` + `verifyOtp`
    `email_change` (mesmo id, pontos ficam); o tipo nunca vem livre do cliente (`parseTipoCodigo`). Ao entrar, recarrega a página de
    origem inteira (todos os componentes leem a sessão nova). (b) **Flag:** `LOGIN_CODIGO_POR_PADRAO = false` em `lib/auth/codigo.ts`
    (sobrescrita `NEXT_PUBLIC_LOGIN_CODIGO`). O pedido era ligar sozinho ao detectar o SMTP configurado, mas o agente não tem como ver
    o SMTP nem os modelos do Supabase (sem Management API, sem caixa de e-mail) e, sem os modelos com `{{ .Token }}`, o e-mail traria
    só o link; por isso liga ao concluir o item da Sessão manual (opção reversível e segura). Até lá o link mágico segue igual.
    (c) E2E sem Supabase: cookie `radioon_teste_codigo` liga o código na tela; **só fora de produção** o servidor simula envio e
    aceita `123456` (`000000` = expirado), sem criar sessão. (d) Modelos em `docs/email-templates/` (Magic Link, Confirm signup e
    Change Email, HTML + texto, assunto "Seu código radioOn: {{ .Token }}") e guia do SMTP Gmail (465, remetente "radioOn", 20 e-mails/h,
    OTP de 600 s). (e) Fatia 2: Google Identity Services (botão oficial + One Tap, `signInWithIdToken` com nonce), textos do painel
    ("Entre na radioOn"), rota `/entrar`, concluir a ação pendente após entrar, protótipo.
103. **Login v2, fatia 2 — Google oficial, One Tap, painel único e ação pendente (issue #120, 2026-11-15):** (a) Botão oficial
    "Fazer login com o Google" (Google Identity Services) no painel, em `/entrar`, `/login` e no convite do Perfil; o token de ID vai a
    uma server action que chama `signInWithIdToken` (sessão anônima: tenta `linkIdentity` com o token antes, mesmo id; senão entra
    na conta). **Nonce:** 32 bytes aleatórios no navegador; o Google recebe só o SHA-256 em hex, o Supabase recebe o cru e compara.
    O servidor só aceita token com formato de JWT (≤ 4 KB) e nonce hex de 64. (b) **Client ID** público gravado como padrão
    (`lib/auth/google.ts`; lido do redirecionamento OAuth público do próprio projeto), sobrescrita `NEXT_PUBLIC_GOOGLE_CLIENT_ID`;
    flag `LOGIN_GIS_POR_PADRAO = true` (sobrescrita `NEXT_PUBLIC_LOGIN_GIS`). O script do Google só carrega na **origem cadastrada**
    (`https://radioon-ten.vercel.app`; sobrescrita `NEXT_PUBLIC_GOOGLE_ORIGENS`): em prévias, CI e local o Google recusaria o botão,
    então fica o botão de redirecionamento de antes — que também é o reserva se o script não carregar em 4 s. Não há como o agente
    "detectar" a origem cadastrada além disso; o Julio já a cadastrou (item 0 da issue). (c) **One Tap:** só visitante sem conta, no
    máximo uma vez por sessão (`sessionStorage`), 2,5 s depois de abrir a tela, nunca em login/termos/privacidade/onboarding nem com
    `<dialog>` aberto (player em tela cheia, stories, painéis) ou camada modal ativa (gaveta, menu Criar); se uma delas abrir com o
    One Tap na tela, ele é cancelado (MutationObserver). (d) **Painel único** (`components/conteudo-login.tsx`): logo, "Entre na
    radioOn", "Música independente do mundo todo. Ouça, siga artistas e envie suas faixas.", motivo da ação em âmbar, Google, "ou",
    e-mail → link/código, aceite. `/entrar` é a rota direta com o mesmo conteúdo; `/login` continua (destino dos redirecionamentos
    das páginas protegidas) e mostra o mesmo. (e) **Ação pendente:** `pedirLogin(motivo, destino, acao)` guarda `{acao, destino, em}`
    no `localStorage` por 15 min (sobrevive ao redirecionamento e ao link em outra aba); fechar o painel desiste. De volta com conta
    à tela de destino, `useAcaoPendente` conclui uma vez (hoje: Seguir no perfil e no story de bio). É só lembrete do cliente; o
    servidor decide. Curtir/comentar continuam voltando à tela de origem sem concluir sozinhos (próximo passo, se pedido).
    (f) E2E: cookie `radioon_teste_gis` libera o GIS em qualquer origem com o script do Google trocado por um falso; só fora de
    produção o servidor aceita o token `teste.google.ok` sem criar sessão (não chama o Supabase).

104. **Playlists v2, fase 1, fatia 2 — editor (issue #122, 2026-11-15):** (a) **Sugestões** no painel "Adicionar faixas"
    (`PainelInferior` do design system), com a busca vazia, nesta ordem: "Agora combina com <clima do horário>", "Mais <gênero
    predominante da playlist>", "Ouvidas recentemente" (histórico local do Continue ouvindo, só neste aparelho) e "Suas curtidas"
    (reações do player); até 6 por grupo, sem repetir entre grupos nem sugerir o que já está; grupo vazio some; sem nenhum grupo,
    mostra o catálogo (`lib/playlists/sugestoes.ts`, testado). (b) **Prévia de 15 s:** tocar a capa no painel usa o player global
    (um só `<audio>`, mesma URL assinada reaproveitada — decisão 22) a partir de ~30% da faixa e pausa sozinha aos 15 s; menos de
    30 s contínuos nunca vira escuta válida, então não gera pontos. (c) **Arrastar** pela alça reordena (o servidor só recebe a
    ordem final ao soltar); as setas ↑/↓ com foco na alça fazem o mesmo pelo teclado (substituem os botões Subir/Descer).
    **Deslizar** a linha ≥ 96 px para a esquerda remove; a lixeira continua. (d) **Capa automática** (`CapaPlaylist`): mosaico 2×2
    das 4 primeiras; com 1–3 faixas, a capa da primeira; vazia, a arte gerada do título — no editor e na página. (e) Fica para as
    próximas fatias: foto própria com recorte (`covers/`), mini editor de capa, artista ativado no 1º envio, notas/destaque no editor,
    E2E logado (a prévia da Vercel não tem sessão de teste) e toda a fase 2.
105. **Playlists v2, fase 1, fatia 3 — capa própria com recorte (issue #122, 2026-11-15):** (a) No editor, a capa vira botão
    (selo de câmera) que abre o painel "Capa da playlist": **Escolher foto** → quadro quadrado com grade de terços, **arrastar**
    (ou setas) para enquadrar e **zoom** 1–3× (controle deslizante ou +/−); "Usar esta capa" gera no navegador (canvas) um JPEG
    quadrado de até 1000 px (qualidade 0,86 → 0,6 até caber em 2 MB) e envia direto ao bucket. "Usar o mosaico das faixas" volta à
    capa automática. (b) Servidor: `POST /api/playlists/[id]/capa` só para conta dona (sem anônimo), valida tipo/tamanho e assina o
    PUT (10 min) em `covers/<conta>/<uuid>` (servido pelo proxy); a action `definirCapa` só aceita chave `covers/<própria conta>/<uuid>`
    e confere com 1 HEAD que o arquivo chegou antes de gravar `playlists.cover_path` (coluna da migration `20261113020000`, grant de
    update já existente: **sem migration**). (c) `GET /api/playlists/[id]/capa?v=<8 primeiros do uuid>` redireciona à imagem; a RLS
    só mostra playlist pública ou do dono; cache de 15 min (público só se a playlist é pública) e `v` muda a cada capa nova.
    (d) Trocar a capa não apaga o arquivo antigo no bucket (sem escrita destrutiva; limpeza física fica com a remoção pós-beta do
    PLANO.md). (e) O cartão 9:16 e as listas seguem com a capa da 1ª faixa; usar a capa própria neles fica para a fase 2.

106. **Curadoria por faixa no editor da playlist (#122, fase 1, fatia 4; 2026-11-16).** (a) Cada faixa do editor ganha o botão ⋯
    que abre um painel inferior com **Destacar**, **Ocultar** (interruptores, aplicados na hora e desfeitos se o servidor recusar) e
    **Sua nota** (até 280 caracteres, salvar explícito). (b) Grava pela ação `curarFaixa`, que valida a mudança com `parseCuradoria`
    (só `note`/`featured`/`hidden`, tipos exatos) e usa service_role **só depois** de o RLS do cliente do usuário confirmar que a
    playlist é dele — mesma regra de `/curador`, porque o usuário só tem UPDATE em `position`. **Sem migration.** (c) Na lista, a
    faixa destacada mostra estrela, a oculta fica esmaecida com o ícone de olho cortado, e a nota substitui o nome do artista na 2ª
    linha. (d) As ações antigas de `app/curador/actions.ts` (alternarMarca, salvarNota, moverFaixa) seguem para a página de
    Programação; a tela de curadoria agora é o editor.

107. **Artista ativado no 1º envio (#122, ajuste da #116; 2026-11-16).** (a) `/enviar` deixa de mandar quem não é artista para
    `/onboarding`: ouvinte vê o formulário com a linha "Seu perfil de artista é ativado no primeiro envio". (b) A troca acontece **só no
    servidor**, nas rotas `/api/tracks/upload` e `/api/albums/upload`, por `ativarArtista` (`lib/auth/ativar-artista.ts`, service_role,
    id da sessão, `update ... where role in ('listener')`), antes de criar a faixa; regra pura `papelNoEnvio` (envia/ativa/confirma)
    testada. (c) Playlister (`curator`) **confirma** antes ("Usar como artista"), porque criar ou mudar a Programação por horário é só
    de curator (RLS de `programs`); a opção mais segura é não tirar esse acesso sem um toque explícito. (d) `/onboarding` continua
    existindo (stories e links antigos); "Minha rádio" passa a levar direto a "Enviar música". Sem migration.

108. **"Sua faixa está em N playlists" (#122, fase 2, item 5; 2026-11-16).** (a) Conta só playlists **públicas de outras pessoas**
    (as do próprio artista não inflam o número), ignora itens ocultos pelo playlister e faixas não publicadas; apagadas já somem pela
    policy restritiva. (b) Lida com o cliente da sessão (RLS: anônimo/visitante só vê playlists públicas), sem service_role nem migration;
    `presencaEmPlaylists` em `lib/playlists/queries.ts`, regra pura `contarPresenca` testada. (c) Perfil: o dono vê "Sua faixa está em
    N playlists" / "Suas faixas estão em…"; quem visita vê "Em N playlists" (dado público). Meus envios: frase sob "Faixas" e chip
    "Em N playlists" em cada faixa publicada. Zero → nada aparece. (d) Item 6 da fase 2 (pós-beta: colaborativas e notificações) já
    estava no PLANO.md.

109. **Mini editor de capa (#122, fase 2, item 4; 2026-11-16).** (a) No painel "Capa da playlist", a opção **Criar capa** abre o
    estúdio: 6 fundos da marca desenhados no canvas (Noite, Âmbar, Entardecer, Sulcos, Ondas, Faixas), título com 3 fontes
    (Clássica = Geist, Editorial = Fraunces, Cartaz = Bebas Neue, self-hosted pelo `next/font` com `preload: false`, só no editor) e
    12 figurinhas musicais (traços dos ícones Lucide, ISC, copiados para `lib/playlists/estudio-capa.ts` como `Path2D`). (b) Título e
    figurinhas se arrastam sobre a prévia (alças acessíveis: setas movem, + e − mudam o tamanho, Delete remove) e se redimensionam
    pelo controle "Tamanho"; no máx. 8 figurinhas; cada nova vai para uma vaga da borda. (c) O mesmo `desenharCapa` gera a prévia
    (720 px) e a imagem final (1000 px): **PNG** gerado no navegador, com JPEG 0,9 só se passar de 2 MB; envio pela mesma rota assinada
    da foto própria (`covers/`, servida pelo proxy). **Sem migration** e sem rota nova. (d) A composição não é salva (só a imagem);
    reabrir o estúdio começa do título atual.

110. **Hub de playlists (#122, fase 2, item 1; 2026-11-16).** (a) Rádio > Playlists passa a ser o hub, na ordem: **Seleção radioOn**
    (carrossel das playlists automáticas por novidades, gênero e clima), **Playlists em alta** (mais salvas em 7 dias), **Playlisters em
    destaque** (salvamentos das playlists públicas + seguidores), **Mais playlistados** (artistas cujas faixas entraram em mais playlists
    públicas **de outras pessoas** na semana, por `playlist_tracks.added_at`; empate divide a posição, 1º–3º com selo âmbar) e o card
    **Monte sua playlist**; depois, "Todas as playlists". O título "Em alta" virou "Playlists em alta" porque o Explorar já tem o carrossel
    de faixas "Em alta". (b) Cada seção só aparece com **≥ 3 itens** (`HUB_MINIMO`); sem dados falsos em produção (a demonstração, com
    uma 3ª playlist, salvamentos e seguidores, só existe fora de produção). (c) Contagens no servidor com service_role, lendo **só**
    `playlist_saves.playlist_id/created_at` e `follows.followed_id` (nunca quem salvou ou segue), dentro do catálogo em cache de 60 s;
    salvamentos de playlists privadas/apagadas são descartados pela lista pública lida com o papel anônimo. **Sem migration.** Regras puras
    em `lib/playlists/hub.ts`, testadas. (d) Explorar mostra o mesmo hub sem a Seleção (já está na Rádio); "Playlisters em destaque"
    substitui "Playlisters em alta" quando tem o mínimo. (e) Tema da semana e curadores oficiais (itens 2–3) ficam para as próximas fatias.

111. **Curadores oficiais (#122, fase 2, item 2; 2026-11-16).** (a) Um curador oficial por gênero ("radioOn Jazz", "radioOn Indie"…;
    "Outro" fica de fora), criado pela conta oficial no mesmo modelo do perfil radioOn: **perfil virtual** com id fixo
    (`00000000-0000-4000-8000-0000000001NN`), sem usuário no Auth, sem linha em `profiles` e **sem migration**. Lista única em
    `lib/radio/curadores.ts`; criar outro curador = acrescentar uma linha por PR (o gate revisa). Criar contas reais no Auth para eles
    exigiria service_role escrevendo usuários e não daria nada além disso no beta. (b) Cada curador assina a Seleção radioOn do seu
    gênero ("Jazz na radioOn" → "Seleção de radioOn Jazz ✓"); Novidades e climas seguem com o perfil radioOn. (c) Perfil
    `/perfil/<id>` com nome, selo "Curador oficial", frase e as playlists que assina; sem playlist no momento → 404 (nada de perfil
    vazio nem simulado). Perfis oficiais não podem ser seguidos (`podeSeguir` recebe a lista `IDS_OFICIAIS`). (d) Hub: seção
    "Curadores oficiais" logo após a Seleção, só com ≥ 3 curadores ativos (mesmo mínimo do hub); o perfil radioOn lista os curadores
    ativos. O selo (`BadgeCheck`) é decorativo (`aria-hidden`); a legenda do carrossel mostra só curador + selo. (e) Demonstração (fora
    de produção): 9 faixas em 3 gêneros (MPB, Indie, Jazz), 3 por gênero, para o E2E ver a Seleção por gênero e os curadores.

112. **Tema da semana (#122, fase 2, item 3; 2026-11-16).** (a) A conta oficial define o tema de cada semana ISO em
    `lib/playlists/tema.ts` (`TEMAS_DEFINIDOS`, por PR revisado pelo gate), no mesmo modelo dos curadores oficiais: sem tela de
    administração nem credencial nova. Semana sem tema definido usa um rodízio fixo de 8 temas (estável por semana), então o hub
    nunca fica sem tema. (b) Migration aditiva `20261116000000`: coluna anulável `playlists.tema_semana` ("AAAA-SS", com check) e
    trigger que só aceita marcar a **semana atual** (UTC, `IYYY-IW`), inclusive para o service_role: ninguém marca uma semana
    passada para entrar no destaque. O dono marca/desmarca com o grant de update que já existia (RLS do dono; anônimo bloqueado pela
    restritiva); a ação `marcarTema` usa a semana do relógio do servidor. Testado no PGlite. (c) Hub: seção "Tema da semana" logo
    após Curadores oficiais, com o banner do tema (editorial, sempre visível) e "Monte a sua"; playlists marcadas na semana só com
    ≥ 3 (`HUB_MINIMO`); "Destaques do tema passado" = as mais salvas **durante a semana anterior** entre as marcadas com o tema dela
    (salvamentos lidos só como `playlist_id/created_at`), com pelo menos 1 salvamento. Explicação longa atrás de `Ajuda`.
    (d) Editor: banner do tema com o interruptor "Tema da semana" (rascunho pode marcar; só aparece no hub depois de publicada).
    Página pública: chip "Tema da semana: …" (ou "Tema: …" de semanas passadas). (e) Demonstração (fora de produção) marca as 3
    playlists com a semana atual para o E2E ver a seção.
113. **Skills de qualidade e acessibilidade automática (#185; 2026-11-16).** (a) `web-design-guidelines`, `react-best-practices`
    e `composition-patterns` vendorizadas de vercel-labs/agent-skills (MIT) no commit `1a2c79d`, lidas por inteiro antes (sem
    scripts, sem instruções sobre regras/permissões/credenciais). A `web-design-guidelines` buscava as regras numa URL a cada uso:
    as regras foram copiadas para `guidelines.md` (vercel-labs/web-interface-guidelines `434b7f9`) e o SKILL.md lê só o arquivo
    local. Uso registrado no CLAUDE.md. (b) `@axe-core/playwright` em `e2e/acessibilidade-mobile-visual.spec.ts` (iPhone e
    Android emulados): Home, filtro Faixas, stories, mini player e player cheio (quando há faixa), Explorar, Biblioteca, Perfil,
    Configurações, Enviar (→ login) e Login; reprova em "serious"/"critical" (WCAG 2.0–2.2 A/AA + boas práticas). Única regra
    violada: `label-content-name-mismatch` (2.5.3). Corrigida de verdade onde o nome podia conter o texto visível: "Ouvir agora"
    (nome começava por "Tocar"), mini player e "A seguir" (subtítulo/duração no nome) e cartões de carrossel (espaço entre título
    e artista: o axe junta o texto visível de spans em bloco sem separador). **Exceção** (`data-a11y-nome="cartao"`, vira aviso
    no anexo): linhas de faixa e cards de story, cujo nome curto ("Tocar X, Artista", "Ver stories de X") contém o rótulo
    principal visível, mas não os metadados (duração, escutas, gênero, "Novo"); repetir tudo no nome pioraria o leitor de tela.
    Os nomes existentes não mudaram (os E2E seguem iguais). (c) Cores antigas (`#0f0f23`, `#ff6b35`…) só existiam no CLAUDE.md:
    descrição trocada por marinho/âmbar/gramofone/tokens; o código já usava os tokens.
114. **Lighthouse CI como aviso, no app compilado do CI (#185; 2026-11-16).** A issue pede a prévia, mas a prévia exige o secret
    `VERCEL_AUTOMATION_BYPASS_SECRET`, e usar secret num workflow é alteração protegida (trava). Opção segura e reversível: job
    `lighthouse` no `ci.yml` (sem secrets nem mudança de permissões) com `@lhci/cli@0.16.1` via `npx` (sem dependência no
    projeto), contra `next build && start` com Supabase fictício (catálogo de demonstração), perfil celular com throttling simulado,
    1 execução por página (`/`, `/explorar`, `/faixa/<demo>`). Orçamento LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 300 ms como `warn`
    (`lighthouserc.json`), job com `continue-on-error` e tabela no resumo da execução (`scripts/lighthouse-resumo.mjs`). Linha de
    base local (2026-11-16): `/` LCP 3,7 s, TBT 907 ms; `/explorar` LCP 4,1 s; faixa LCP 3,1 s; CLS 0 nas três. Virar bloqueio
    a partir de 2026-11-23 se não houver regressão (exige corrigir LCP/TBT antes); medir na prévia fica para o PR protegido semanal.

115. **Eficiência do agente (#188; 2026-11-16).** (a) DECISIONS.md virou índice (uma linha por decisão, ≤ 10 KB); o texto
   completo foi para `docs/historico/decisoes.md`, sem mudar a numeração (o código cita "DECISIONS n"). (b) CONTEXTO.md
   reescrito com ≤ 8 KB (estado, fila, pendências, próximo passo); a versão completa até 2026-11-16 ficou em
   `docs/historico/CONTEXTO-2026-11.md`. Medido: CONTEXTO 43,5 → 5 KB; DECISIONS 68,6 → 4,9 KB. (c) Sem PR só de docs e sem
   novos `docs/reports/*.md`; lotes, fatias maiores, "Próximo passo" e métrica semanal viram regras no CLAUDE.md (fora das TRAVAS),
   que também perdeu duplicações (autoplanejamento/aprovação, canal único). (d) Parte protegida num PR à parte: o gate pula
   `validar`/`e2e` quando o PR só altera `.md` fora de `.github/`, `.claude/`, `scripts/ci/` e `supabase/` (travas, R1–R4 e a
   checagem de markdown continuam); a Vercel ignora o build **só de produção** para commit só de `.md` (`VERCEL_ENV=production`
   e `git diff HEAD^`), porque o último commit de um PR de código pode ser só o CONTEXTO.md e a prévia tem de existir para o E2E.
   (e) Dependabot majors: `checkout` v7, `upload-artifact` v7 e `download-artifact` v8 (#88–#90) entram no PR protegido;
   TypeScript 6 (#92) e `@types/node` 26 (#93) fechados com comentário e registrados no PLANO.md para o próximo sprint.

116. **Configurações > Aparência (#125, fatia 2; 2026-11-17).** (a) Sem migration: `user_settings.prefs` é jsonb; `sanear`
   passou a aceitar `destaque` (lista fechada `ambar|azul|verde|rosa|lilas`) além dos booleanos `textoMaior` e
   `reduzirAnimacoes`. (b) Aplicação por atributos em `<html>` (`data-destaque`, `data-texto="maior"` = 112,5 %,
   `data-movimento="reduzido"` = mesmo corte do `prefers-reduced-motion`); script fixo no `<head>` aplica antes da 1ª pintura
   (sem piscar o âmbar) e `components/aparencia.tsx` mantém em dia; a conta sincroniza pelo caminho já existente (gaveta).
   (c) `--color-brand`/`brand-2` do Tailwind passam a seguir `--ds-destaque`, então botões, play, abas e foco mudam juntos; a
   logo é imagem e não muda. Lilás novo (#b69cff escuro / #6a3fd0 claro); os destaques escuros têm contraste alto com o
   texto marinho. (d) **Tema claro/automático fica para fatia própria:** os tokens existem, mas há ~370 classes de cor fixa
   (`text-white`, `bg-night-*`) que quebrariam no claro; migrar para tokens antes de oferecer a opção.

117. **Tema claro e automático (#125, fatia 3; 2026-11-17).** (a) Em vez de trocar classe por classe por `var(...)`, o
   `@theme inline` ganhou `tinta` (= `--ds-texto`), `fundo` (`--ds-bg`), `fundo-2` (`--ds-bg-2`, novo) e `sobre-destaque`;
   troca mecânica em 50 arquivos (`text-white/70`→`text-tinta/70`, `bg-night-900`→`bg-fundo`, `text-night-900` em botão de
   destaque→`text-sobre-destaque`). No escuro os valores são os mesmos de antes (sem mudança visual). (b) Telas sobre capa ou
   foto (player cheio, stories e cards de story, "No ar", abertura) e os cartões coloridos do Explorar ficam sempre escuros:
   `.tema-escuro` redefine os tokens de superfície/texto (o destaque segue o tema da página, par já com contraste). Botão
   Google segue branco (marca), com contorno `--ds-borda`. (c) Preferência `tema` (`escuro` padrão | `claro` | `auto`), lista
   fechada no `sanear`, sem migration (jsonb). `auto` segue `prefers-color-scheme` ao vivo; script do `<head>` aplica antes da
   1ª pintura e ajusta `meta theme-color`. (d) Logo: variante `public/brand/logo-claro.png` ("radio" em marinho) gerada por
   `scripts/brand/gerar-logo-claro.mjs`; troca só por CSS, variante escondida com `loading="lazy"`. (e) Grão do fundo
   desligado no claro (`--ds-grao: 0`); `.foco-claro` usa a cor do texto (branco/marinho). (f) axe do tema claro em Home,
   Explorar e Configurações (`e2e/acessibilidade-mobile-visual.spec.ts`).
118. **Equalizador (#125, Som; 2026-11-17).** (a) Predefinições fechadas em vez de controles livres: `plano` (padrão,
   "Normal"), `graves`, `voz` e `agudos` (`EQS`/`BANDAS_EQ` em `lib/preferencias/rules.ts`), reforço máximo +5 dB; menos UI e
   nada de valor arbitrário vindo do cliente. (b) 3 bandas `BiquadFilterNode` (prateleira 120 Hz, pico 1 kHz Q 0,9, prateleira
   8 kHz) no mesmo grafo do "Normalizar volume" (fonte → bandas → ganho → limitador); pré-ganho de metade do maior reforço
   (`preGanhoEq`) para o limitador não bombear. (c) Só com o áudio do proxy (Worker responde CORS); origem sem CORS ou sem
   Web Audio toca normal (bandas em 0). `plano` sem normalização não monta o Web Audio. (d) Preferência `eq` no jsonb
   `user_settings.prefs`, saneada por lista (sem migration); muda na hora pela faixa atual (evento `radioon:prefs`).
   (e) UI: o seletor de Tema virou o `Segmentado` genérico em `components/configuracoes.tsx`, reaproveitado pelo Equalizador.
119. **Exportar meus dados (#125; 2026-11-17).** (a) `GET /api/conta/exportar` só para conta de verdade (`getSessionRole`),
   lê com o cliente da sessão (RLS), nunca com service_role, e cada tabela é filtrada pela coluna dona
   (`FONTES_EXPORTACAO` em `lib/conta/exportar.ts`): a RLS deixa ver linhas de outras pessoas em alguns casos (curtidas no
   próprio story, quem me segue) e essas ficam fora. (b) `select("*")` das próprias linhas (são dados da pessoa), teto de
   5000 por tabela, `no-store`, anexo `radioon-meus-dados-AAAA-MM-DD.json` com e-mail e data de criação da conta.
   (c) Áudio e imagens não entram (cota do B2). (d) Botão "Baixar meus dados" na seção Conta das Configurações, com Ajuda.
120. **Seus gostos (#125; 2026-11-17).** (a) Preferência `gostos`: até 5 ids de `GENEROS` (sem "outro"), sem repetição,
   na ordem escolhida (`sanearGostos`), no jsonb `user_settings.prefs` (sem migration). (b) Uso: a Seleção radioOn da Home
   põe as playlists desses gêneros logo após "Novidades da semana" (`ordenarPorGostos` em `lib/radio/home.ts`). A reordenação
   é no cliente (`usePreferencias`): a Home segue em cache compartilhado e a hidratação usa o padrão (sem mismatch).
   (c) UI: chips com caixa nativa em Configurações > Seus gostos, contador "N de 5" e Ajuda.
121. **Foto própria do perfil (#125; 2026-11-17).** (a) Sem migration: a imagem (JPEG quadrado de até 640 px, recortado
   no navegador com máscara redonda) vai direto ao bucket em `covers/<conta>/<uuid>` por URL assinada de 10 min
   (`POST /api/perfil/<id>/foto`, só a própria conta, tipos e 2 MB como capa). (b) A chave fica em
   `user_metadata.foto_propria`, gravada pela sessão (`auth.updateUser`) depois de 1 HEAD; mesmo que o cliente edite os
   metadados, só vale chave do próprio prefixo (`chaveFotoValida`). (c) `GET /api/perfil/<id>/foto?v=<uuid>` é pública como a
   foto do Google: reconstrói a chave sem tocar no banco e redireciona ao proxy/bucket (cache 15 min; foto nova = URL nova).
   (d) A foto própria vence a do Google (`fotoDaConta`) no menu e nas Configurações. (e) Story de bio: `profiles.avatar_url`
   exige https, então grava a rota absoluta com o host atual; `fotoSegura` normaliza qualquer host para o caminho relativo
   (o host gravado nunca vira destino). Se o artista já mostra foto no perfil, trocar a foto atualiza o story. (f) Excluir
   conta limpa `foto_propria`. (g) O recorte foi extraído para `components/recorte-foto.tsx`, usado também pela capa de playlist.

## 122. Primeiro acesso: gostos (2026-11-17, #125 item 6)
(a) Depois de escolher o perfil em `/onboarding`, a pessoa vai para `/onboarding/gostos` (só com conta). (b) Pede até 3
gêneros (`GOSTOS_INICIO`), reaproveitando os chips de Configurações (`components/escolher-gostos.tsx`, limite por prop);
Configurações continua com até 5. (c) "Salvar e continuar" grava no aparelho (a Home lê de lá) e na conta
(`salvarPreferencias`, que saneia no servidor); falha na conta não trava a entrada. "Pular" (ou nenhum gênero) segue sem
gravar. (d) Quem já tem gostos na conta é redirecionado direto. Destino: artista → `/enviar`; demais → Home (`destinoInicio`).
(e) Visitante sem conta não vê a tela: o produto é "entrar e dar play já". "Climas" ficam para quando houver lista de climas.

## 123. Meus envios v2 (2026-11-18, #125 item 4)
(a) Abas Faixas · Álbuns · Playlists · Stories (`Abas` do DS); a aba fica em `?aba=` e, sem ela, abre a primeira com
conteúdo. Os painéis são montados no servidor e só alternados no cliente (`components/meus-envios.tsx`). (b) Cada item usa
`CartaoCapa` horizontal com capa (faixa: própria ou arte; álbum: capa da 1ª faixa com capa; playlist: foto própria ou arte;
story: imagem ou arte), `ChipStatus` e `MenuEnvio` (Editar, Compartilhar, Apagar). (c) Status: faixa Publicada · Preparando
áudio (a lista se atualiza a cada 15 s, no máx. 20 vezes, só com a aba visível) · Falhou com motivo e "Tentar de novo"
(→ `/enviar`; não há reprocessamento no servidor). Playlist privada = Rascunho. Não existe progresso real do preparo no
banco: o chip mostra só o estado, sem porcentagem. (d) Números (`lib/envios/numeros.ts`): reproduções válidas e salvamentos
das faixas, salvamentos das playlists e visualizações dos stories, lidos com service_role só para os ids já filtrados pelo
dono (as policies não deixam o dono ler reações/escutas de terceiros); falha → zero. (e) Duplicatas: mesmo título
normalizado (sem acento, caixa e pontuação) e duração ±1 s; aviso sugere manter a mais ouvida e apagar as outras pelo ⋯
(nada é apagado sozinho). (f) Estados vazios por aba com atalho (Enviar música/álbum, Criar playlist, Criar story).

## 124. Aba Artista no próprio perfil (2026-11-18, #125 item 3)
(a) `/minha-radio` ganha as abas Você · Artista (`components/abas-perfil.tsx`, `?aba=artista`) só para artista com faixa
publicada; os demais veem o perfil como antes. (b) A aba mostra ouvintes únicos, reproduções válidas, "em N playlists"
(públicas de outras pessoas, `presencaEmPlaylists`), faixa mais tocada, reproduções dos últimos 7 dias (`BarrasLeves`, dias
em UTC como o dia de pontos) com a variação contra os 7 anteriores, e a lista das faixas com link para Meus envios.
(c) Dados de `metricasDoArtista` (service_role só leitura, ids das faixas do dono, 10 mil escutas mais recentes); regras puras
em `resumoArtista`/`variacaoSemana` (`lib/tracks/rules.ts`). Estatísticas são privadas: nada disso vai para o perfil público.

## 125. Aba "Você" com estatísticas e perfil público v2 (2026-11-18, #125 itens 1 e 2)
(a) `/minha-radio`: cabeçalho com foto, nome, selos (Artista pelo papel; Playlister com playlist pública), seguidores/seguindo
(contagens de `follows` pela sessão, RLS) e lápis para Configurações. Vale para as duas abas; visitante anônimo segue com o
título "Perfil". (b) Aba "Você": `AnelProgresso` da meta diária + dias seguidos ouvindo (hoje sem escuta mantém a sequência
de ontem); "Seu som da semana" com gêneros (`GraficoCircular`, 4 maiores + Outros), 3 artistas mais ouvidos com foto
(`fotosDePerfis`, validada por `fotoSegura`), Descobertas (% das escutas da semana em artistas ouvidos pela 1ª vez na semana,
janela das 5 mil escutas mais recentes) e minutos por dia (`BarrasLeves`, 7 dias em UTC). "Seu perfil sonoro" por regra fixa
(`perfilSonoro`: descoberta ≥ 50% → Explorador; gênero ≥ 60% → Fã; ≥ 3 gêneros → Ouvido eclético; senão Na onda de). Regras em
`lib/radio/perfil.ts`. Regras de pontos viraram a `Ajuda` "Como ganhar pontos"; com escuta válida em faixa própria aparece
"Faixas suas não contam pontos". (c) Perfil público (`/perfil/[id]`): foto, selos Artista/Playlister e contagem de seguidores
(`Radio.seguidores`, só números). Nada das estatísticas privadas.

## 126. Trilha do artista (2026-11-18, #147)
(a) Depois do primeiro envio publicado, a aba Artista do Perfil abre com "Primeiros passos" (`components/trilha-artista.tsx`):
completar o perfil (foto e frase do artista), enviar a segunda faixa, publicar story com trecho, compartilhar o cartão da faixa
e entrar em uma playlist pública de outra pessoa; barra "N de 5"; cada passo feito vira um selo (`ChipStatus`). (b) Os passos
são derivados a cada leitura (perfil, faixas, stories com `track_id`, `presencaEmPlaylists`): nada novo no banco, sem migration.
"Compartilhar" não tem registro no servidor: fica no aparelho (`radioon_trilha_compartilhou`), marcado pelo botão da trilha
(cartão 1200x630 quando o aparelho aceita arquivo) ou pelo Compartilhar de faixa em Meus envios. (c) Completa, a trilha some e
vira o botão "Trilha do artista completa · ver selos". Após publicar uma faixa, o envio mostra o link "Ver primeiros passos".
Regras puras em `lib/artista/trilha.ts`.

## 127. E2E logado do editor de playlist (2026-11-18, #122)
(a) A prévia não tem conta de teste e criar uma exigiria credencial nova. Em vez de simular a sessão do Supabase, o E2E abre
um rascunho de demonstração: com `demoAtivo()` (nunca em produção) e o cookie de teste `radioon_demo_editor=1`, a playlist
`00000000-0000-4000-8000-000000000701` sai de `obterPlaylist` como rascunho do próprio visitante (`mine: true`, 3 faixas demo).
(b) As server actions do editor (título/descrição, adicionar, remover, reordenar, curadoria, Tema da semana) respondem
`{ ok: true }` para esse id sem tocar no banco; publicar responde com aviso ("Demonstração: a playlist não é publicada.").
Nenhuma permissão é ampliada: o atalho só vale para o id fixo de demonstração, só fora de produção, e não grava nada.
(c) E2E: `e2e/playlist-editor-mobile-visual.spec.ts` (fluxo completo, com prints) e axe do editor e do painel de adicionar em
`e2e/acessibilidade-mobile-visual.spec.ts`. Sem o cookie, o id de demonstração dá 404. Código em `lib/playlists/demo-editor.ts`.

## 128. Botão "Instalar a radioOn" (2026-11-18, #206)
(a) `beforeinstallprompt` é capturado no carregamento do app (`lib/instalar-cliente.ts`, importado por `RegistrarSW`) com
`preventDefault`: a faixa automática do navegador some e a radioOn oferece o botão (gaveta ☰ e aviso na Home). Um toque chama
`prompt()`; o evento só vale uma vez (recusou → o item passa a mostrar os passos do menu ⋮).
(b) Plataforma pelo user agent (`lib/instalar.ts`, testado): app interno (WhatsApp, Instagram, Facebook, WebView `; wv)`) →
"Abra no navegador para instalar" + copiar link; iPhone/iPad → 3 passos (Compartilhar → Adicionar à Tela de Início →
Adicionar); Android sem o evento → 3 passos do menu ⋮; computador sem o evento → nada. `display-mode: standalone` ou
`navigator.standalone` (já instalado) → nada.
(c) Aviso da Home: visitas contadas uma vez por sessão do navegador (`radioon_visitas` no localStorage); aparece a partir da
2ª; fechar grava `radioon_instalar_fechado` e esconde por 14 dias. Tudo no aparelho: nada vai ao servidor nem ao banco.
(d) E2E `e2e/instalar-mobile-visual.spec.ts` (iPhone e Android, com prints e axe do painel e do aviso); o evento do Chrome é
simulado, porque a emulação não instala de verdade. **Conferir no celular** após o deploy.

## 129. Revisão pré-beta, fatia 1 (2026-11-23)
(a) axe completo (todas as regras, inclusive "moderate"/"minor") em 17 rotas públicas no Android emulado: só a exceção já
aceita dos cartões (`label-content-name-mismatch`, DECISIONS 113). Lighthouse local (celular, simulado): acessibilidade 100
nas 3 URLs; desempenho 86/93/83, LCP 3,1–3,7 s (aviso; meta 2,5 s).
(b) Logo da interface (`components/logo.tsx`) em WebP sem perda (`scripts/brand/gerar-logo-webp.mjs`): 30 → 14 KB (escuro) e
26 → 12 KB (claro), sem diferença visual. Os PNG continuam em `public/brand/` para os cartões OG (o gerador só aceita
PNG/JPEG), o e-mail do login e o teste de `/brand/logo.png`.
(c) Cards de story (Home e Explorar): os 3 primeiros carregam sem `loading="lazy"` (um deles é o LCP do Explorar); os demais
seguem lazy.
(d) Guidelines: foco visível no campo de texto da capa (o input tinha `outline-none` sem substituto; o contorno vai no
rótulo por `focus-within`); largura e altura nas fotos redondas dos stories (CLS); `touch-action: manipulation` e
`-webkit-tap-highlight-color: transparent` no `<html>` (pinça para zoom continua; só o duplo toque deixa de dar zoom).
(e) Speed Index de 11,8 s na faixa no Lighthouse local é artefato: o servidor local espera o Supabase fictício
(`e2e.invalid`) e o `load` só dispara após ~32 s; não reproduz em produção. Restante (fatia 2): JS não usado (~75 KB) e
bf-cache (`no-store` na página), a avaliar sem quebrar sessão.

## 130. Revisão pré-beta, fatia 2 (2026-11-24)
(a) JS inicial (soma gzip dos chunks citados no HTML, build local): Home 300 → 224 KB e Explorar 293 → 217 KB (−25%).
(b) Import dinâmico manual (`import()` guardado em estado, sem `next/dynamic`) no visualizador de stories
(`components/faixa-stories.tsx`; o chunk começa a baixar no primeiro toque ou foco da linha) e no conteúdo do login
contextual (`components/login-contextual.tsx`; placeholder `role="status"` "Carregando…" com altura fixa). Com
`next/dynamic` o Suspense depende de timers e o E2E de stories (relógio congelado por `page.clock.pauseAt`) travava. A rota `/story/...` e `/entrar` seguem com import estático.
(c) O cliente do Supabase (~65 KB gzip) sai do JS inicial: o `LoginContextualProvider` o importa dentro do efeito que lê a
sessão; falha do import ou sem Supabase → visitante (mesmo comportamento de antes). O `sessao-lida` continua sendo a marca dos E2E.
(d) Não mexidos: `PlayerCheio` (diálogo sempre montado para a animação; ganho pequeno) e `react-dom`.
(e) bf-cache: o `no-store` vem do Next em páginas dinâmicas (cookies da sessão); trocar exigiria cache de páginas com
sessão, risco de mostrar dados de outra conta. Aceito; reavaliar só se o Next oferecer opção segura.

## 131. Revisão pré-beta, fatia 3: medição da Home, Explorar e favicon (2026-11-24)
(a) O TBT de 2,4–5,7 s da Home no Lighthouse (CI e local) **não reproduz**: comparando `main` e branch lado a lado (servidor
recém-iniciado, Long Animation Frames com CPU 4x, 3 rodadas), o bloqueio fica em ~0,3 s e o TBT do Lighthouse em 0,14–0,22 s
nos dois. A troca da pré-montagem das visões escondidas por `<Activity>` foi testada e **revertida** (sem ganho medido).
Os números altos vêm do ambiente: com o Supabase fictício (`e2e.invalid`) o `postgrest-js` retenta cada GET por ~7 s, o
primeiro acesso frio ao Explorar leva ~35 s no servidor e o Lighthouse mede durante esse streaming. Lição: medir sempre
contra um servidor recém-iniciado e comparar com a `main` na mesma máquina (porta 3001, `git worktree`) antes de concluir.
(b) Explorar: `reacoesDoUsuario()` entra no mesmo `Promise.all` de stories/bios/seguidos (era uma ida e volta em série ao
Supabase; independente das demais).
(c) Favicon `app/icon.png` (baixado em toda página) em PNG com paleta: 63 → 20 KB, sem diferença visível
(`scripts/brand/gerar-icones.mjs`, opção `paleta`). Ícones do PWA não mudam (só baixam na instalação).
(d) LCP simulado 3,2–3,8 s nas duas versões: caminho crítico de JS (React + Next); o render do elemento já é rápido.

## 132. TypeScript 6 e `@types/node` 26 (2026-11-24)
Item 3 do Sprint 2026-48 (aprovado pelo Julio em 24/11; majors #92/#93 do Dependabot). `typescript` 5.9.3 → 6.0.3 e
`@types/node` 20 → 26 num branch próprio: typecheck, lint (só os avisos já existentes), 390 testes e build verdes sem
mudar código nem o `tsconfig.json` (o `target: ES2017` explícito e `moduleResolution: bundler` não usam opções
depreciadas no TS 6). Risco aceito: `@types/node` 26 descreve APIs mais novas que o Node 24 da Vercel e do CI; os testes
rodam em Node 24 e pegam o uso de API inexistente. Se aparecer, fixar `@types/node` na major do runtime.

## 133. Login por código de 6 dígitos ligado (2026-11-25)
O Julio comentou "sessão manual 6 feita" na #120 em 24/11 (Gmail dedicado, SMTP, rate limit 20/h, OTP de 6 dígitos e
modelos com `{{ .Token }}` no Supabase). `LOGIN_CODIGO_POR_PADRAO` passa a `true` em `lib/auth/codigo.ts`; o menu do
visitante diz "Entrar com código por e-mail". O link mágico continua no código como reserva: se o e-mail com código
falhar em produção, `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel volta ao link sem mudar código (precisa de redeploy).
Risco aceito: o agente não consegue ver o e-mail real; conferir no celular fica na lista do Julio (Sessão manual).

## 134. Perfil com identidades: Ouvinte, Artista e Playlister (2026-12-01)
Issue #231 (fila do Julio). `/minha-radio` ganha o seletor segmentado deslizante (DS `Abas`, agora com indicador que
desliza e respeita reduzir movimento). As três abas aparecem sempre para quem tem conta: sem faixa publicada (Artista)
ou sem playlist publicada (Playlister), a aba mostra um convite curto ("Envie sua primeira música" / "Monte sua primeira
playlist"), nunca vazia. Visitante anônimo vê só a aba Ouvinte. Aba lembrada por `?aba=` (vale mais) e `localStorage`
(`radioon:aba-perfil`); "voce" antigo vira Ouvinte. "Seus gostos", "Perfil de artista" e o interruptor "Story de bio"
saem de Configurações. Perfil de ouvinte: gêneros (até 5), climas (até 3, novos; a Home sobe as seleções deles depois
dos gêneros) e modo descoberta (Familiar/Misto/Novo, guardado nas preferências para as recomendações; ainda sem efeito).
O rótulo do perfil sonoro é calculado das escutas da semana (não editável). Sem migration: tudo em `user_settings.prefs`.
Playlister: não existe escuta por playlist no banco; "escutas" = soma das escutas válidas das faixas dela (dito na
Ajuda). Perfil público: mesmo seletor, só abas com lado público (gêneros preferidos se o perfil for público, faixas e
bio, playlists); aba inicial Artista > Playlister > Ouvinte. E2E logado: cookie `radioon_demo_perfil=1` (só fora de
produção, como o editor demo da #122) abre a artista demo Lia Norte; nada é gravado na conta.

## 135. Temas Original, Grafite e Azul On + equalizador ao vivo (2026-12-01)
Issue #232 (fila do Julio, feedback). **Temas:** três, todos escuros, com paleta completa por tema em `app/globals.css`
(`data-tema="grafite|azul"`; Original = sem atributo): fundo, degradê, superfícies, bordas, textos e texto sobre o âmbar.
O âmbar #E89A3C é fixo. Tema claro, automático e "cor de destaque" saíram: o saneamento descarta os valores antigos, então
quem usava volta ao Original sem migration. `night-900/800` agora seguem o tema; `.tema-escuro` (telas imersivas) só fixa
`color-scheme`. A meta `theme-color` acompanha o tema (todas as cópias que o Next inserir); o `manifest` do PWA é estático e
fica com o marinho (não dá para variar por pessoa). Prévias em miniatura usam `[data-tema-previa]` com os mesmos tokens.
**EQ:** 10 bandas (60 Hz–16 kHz; prateleiras nas pontas, picos Q 1,4) + pré, rampas `setTargetAtTime` (sem estalos),
compressor leve só na predefinição Noite, limitador e `AnalyserNode` para o espectro. "Comparar" zera a curva na hora sem
mudar o ajuste. Personalizados (até 3, nome único; mesmo nome substitui) e a curva manual ficam em `user_settings.prefs`
(conta) ou no aparelho (visitante). Áudio do mesmo domínio (faixas demo das prévias) também passa pelo Web Audio, o que
deixa o E2E exercitar o EQ de verdade. Sem CORS (B2 direto), o painel avisa e a faixa toca sem EQ. O painel é carregado
só na 1ª abertura (`next/dynamic`). Configurações › Som fica só com "Abrir equalizador" e "Normalizar volume"; se nada
estiver tocando, o painel toca um trecho da faixa "No ar".

## 136. Story de bio com interações (2026-12-02)

O story de bio era virtual (id `bio-<artista>-<hash>`, sem linha no banco), e todas as tabelas de interação têm FK para
`stories(id)` e as rotas exigem uuid. Opção escolhida (mais segura e aditiva): coluna `stories.bio boolean` (nula ou
true) e índice único parcial `(author_id) where bio`. O servidor (service_role) cria a linha quando o artista tem story de
bio; o id virtual segue como chave de "visto" (muda quando foto/bio/faixa mudam) e a linha dá o uuid das interações.
Sem policy nova: curtidas e visualizações valem para sessão anônima, comentários só com conta (como nos outros stories).
Fatiado: migration primeiro (PR próprio), código depois. Listagens de posts filtram `bio is null`.

## 137. Editor visual de story (#249, fatia 1) — 2026-12-02

Criar > Story abre um editor em tela cheia 9:16: deslizar troca entre 8 fundos (3 tons dos temas + 5 gradientes da marca),
tocar cria texto (3 letras, 7 cores, alinhamento, destaque), arrastar move, dois dedos escalam e giram, soltar na faixa de
baixo apaga. O palco trabalha em unidades de exportação (1080 × 1920) e a tela só reduz com `transform: scale`; quebra de
linha e posições vêm da mesma função (`lib/stories/editor.ts`), então a tela e o canvas coincidem.
Opção mais segura e reversível: **sem mudar API nem banco**. "Publicar" gera um WebP 1080 × 1920 e usa `POST /api/stories`
(texto dos blocos vira o `body`, para leitores de tela e o cartão) + upload assinado. O formulário antigo limita o lado maior
a 1080 px, então nenhuma imagem antiga tem 1080 × 1920: o visualizador usa esse tamanho exato para mostrar o story em tela
cheia (`object-contain` sobre a própria imagem desfocada) sem repetir o texto. Foto e trecho de música seguem no formulário
simples (`/stories/novo?simples=1`, botão no topo do editor) até as fatias 2 e 3. E2E: cookie `radioon_demo_perfil` abre o
editor sem conta fora de produção e o "Publicar" só monta a imagem no aparelho.

## 138. Editor de story, fatia 2: foto com filtros (#249) — 2026-12-02

O botão de imagem do topo abre a galeria; a foto entra inteira no palco (o fundo aparece nas sobras) e usa os mesmos gestos
do texto: arrastar, pinça, giro e lixeira; tocar nela cria texto. Alternativa por teclado: setas movem, + e − escalam,
Delete tira. Filtros Original, P&B, Quente, Frio e Vintage são matrizes de cor 4 × 5 em `lib/stories/editor.ts`: a prévia
usa `filter: url(#…)` com `feColorMatrix` (sRGB) e a exportação aplica a mesma matriz nos pixels da camada da foto, então o
resultado é igual em todo navegador (sem depender de `ctx.filter`, ausente em Safari antigo). Nada da foto original sobe:
"Publicar" gera o WebP 1080 × 1920 de sempre (compressão no navegador, qualidade cai até 0,35 para ficar ≤ 1,5 MB), pela
mesma API e upload assinado (servido pelo proxy). Música segue no formulário simples (`?simples=1`, ícone de nota) até a fatia 3.

## 139. Voltar faixa no Player On e no mini player (#258) — 2026-12-02

Uma função pura (`acaoAnterior` em `lib/player/fila.ts`) decide o "anterior" para o player cheio, o Player On, o mini player
e a tela de bloqueio (Media Session): posição > 3 s reinicia; senão toca a anterior da fila; no início da fila (ou fora
dela) reinicia. Antes, no início da fila nada acontecia. Player On: com faixa tocando, anterior · play/pause · próxima
centralizados (56/64 px); parado, só "Ouvir agora". Mini player: mantém play/pause e próxima e ganha o deslize horizontal
na faixa (≥ 64 px e mais horizontal que vertical; `touch-action: pan-y` preserva a rolagem); a capa acompanha o dedo, exceto
com "reduzir animações" (do app ou do sistema), quando o gesto vale sem a animação. Deslizar para cima não existia: não criado.
Junto: o CodeQL marcou 2 alertas altos ("DOM text reinterpreted as HTML") no `<img src>` com o `blob:` da foto do editor
(#260). Na prática era seguro (endereço do próprio `createObjectURL`), mas o PAT não dispensa alertas: a foto passou a ser
desenhada em `<canvas>` (prévia ≤ 1440 px, amostras ≤ 96 px) e o endereço temporário é liberado logo após decodificar.

## 140. Editor de story, fatia 3: figurinha de música (#249) — 2026-12-02

O ícone de nota abre a lista das faixas da Rádio (com busca); escolhida a faixa, o trecho de 15 s é escolhido deslizando
sobre a onda (guia visual determinístico, como no player cheio; `input range` acessível por cima) com prévia de áudio em
laço (URL assinada de `/api/tracks/[id]/play`; pausa o player principal). A figurinha tem 3 estilos alternados por toque
(cartão, barra, vinil) e os mesmos gestos/teclado da foto. Para a tela e a imagem publicada coincidirem, a figurinha é
desenhada em canvas pela mesma função (`components/editor-story/figurinha.ts`); no vinil, o disco é uma camada própria que
gira na tela (parado com menos animação) e sai estático na imagem. A capa vem de `/api/tracks/[id]/capa` → proxy com CORS
(`crossOrigin="anonymous"`); se a leitura de pixels falhar, usa a arte gerada (cores de `capaGerada`), para nunca "sujar" o
canvas e quebrar a publicação. A cor média da capa vira o fundo "Cor da capa" (entra no fim da lista de fundos e é aplicado
sozinho quando não há foto). Publicar envia `trackId` e `clipStart` na API de sempre: o visualizador já toca o trecho.
O botão do formulário simples saiu do editor; a rota `?simples=1` fica como reserva até a fatia 4.

## 141. Editor de story, fatia 4: figurinhas da marca e compartilhar (#249) — 2026-12-02

"Figurinhas musicais da marca (as dos comentários)" são os 4 selos de `FIGURINHAS` em `lib/stories/moderacao.ts` ("No repeat",
"Que solo", "Hino", "Arrepiou"): uma fonte só, sem lista nova. No palco viram pílulas âmbar desenhadas em canvas pela mesma
função da exportação; tocar alterna contorno/cheia; arrastar, pinça, giro, lixeira e teclado como os outros itens; vários
selos podem coexistir. Ao publicar, o editor abre o painel de compartilhar que já existia no visualizador
(`PainelCompartilharAlvo`: Instagram pela folha nativa com o cartão 9:16 de `/api/stories/[id]/cartao`, WhatsApp, Facebook,
LinkedIn, copiar link). Com as 4 fatias entregues, o formulário simples (`/stories/novo?simples=1` e `components/story-form.tsx`)
foi removido. Vídeo segue pós-beta.

142. **Login Google no Android (#264).** No Chrome Android sem conta Google conectada (contas só no aparelho), o botão com FedCM abria a tela nativa "adicionar conta", que recusa o e-mail. O botão passou a usar o modo popup do GIS (sem `use_fedcm_for_button`), que mostra "Escolher uma conta" na web. One Tap (automático, não clicado) mantém FedCM. Cenários: Chrome conectado → popup com a conta; Chrome sem conta → popup; várias contas → seletor; navegador interno → "Copiar link". "Colar código" saiu da etapa do código; e-mails mostram só o número e "Vale por 10 minutos."

143. **Cloudflare sem Cache Components (#287).** No Worker (OpenNext 1.20), com `cacheComponents: true` toda página dava "Worker hung" (500) e só `/api/*` respondia; o `proxy.ts` (middleware Node, experimental) não era a causa (rotas fora do matcher também falhavam). Desligado `cacheComponents` e `partialPrefetching`; o único `"use cache"` (catálogo público da Home) virou `unstable_cache` (revalidate 60 s, tag `catalogo`, invalidada por `revalidateTag`). Sem incrementalCache no OpenNext, o cache não persiste entre requisições; avaliar KV (grátis) se a CPU/latência da Home pedir. Todas as rotas seguem dinâmicas (nenhuma página pré-renderizada no build).

144. **Embed de profiles sempre com dica (#326).** `playlist_saves` (playlist_id → playlists, user_id → profiles, PK composta) é vista pelo PostgREST como tabela de junção, criando um segundo relacionamento playlists↔profiles. O embed `profiles(display_name)` passou a falhar com PGRST201 (ambíguo) em toda leitura de playlist; antes da #327 isso virava `null` → 404 para o dono (e para playlists públicas). Correção: `profiles!curator_id(display_name)`. Regra: todo embed de `profiles` (e de qualquer tabela com junções) usa dica por coluna ou nome da FK; `tests/embed-profiles-ambiguo.test.ts` reprova embed sem dica.

145. **Next 16.5.0 fora até validar no Worker (#316/#330).** O PR agrupado do Dependabot passou no gate (E2E roda `next start`, não o Worker), mas no Cloudflare (OpenNext) toda rota, inclusive `/api/health`, deu 500 em três deploys seguidos. Rollback por revert (o deploy só roda da `main`, ambiente `producao-db`). Para o gate não aceitar de novo, `tests/versao-next.test.ts` lista versões quebradas. Os demais pacotes do grupo voltam num PR próprio. Lição: bump de `next`/`@opennextjs/cloudflare` precisa de `opennextjs-cloudflare build` (e, se possível, `wrangler dev`) antes do merge.

146. **Entrar com Google no toque (#332).** No Android o modo ativo (`use_fedcm_for_button`, #318) só enxerga contas logadas
no Chrome e, sem nenhuma, pede PIN e "adicionar conta ao dispositivo". O modo passivo (`accounts.id.prompt` com
`use_fedcm_for_prompt`) usa as contas do sistema. Decisão: o botão "Entrar com Google" passa a ser nosso (design system, logo
oficial em `public/brand/google-g.svg`) em todos os pontos de login; no toque inicializa o GIS com nonce novo e chama
`prompt()`. Se a gaveta não aparece (`isNotDisplayed`, ou `isSkippedMoment` fora de `user_cancel`/`tap_outside`), ou se a
pessoa toca de novo sem resposta, o próprio botão envia o form (redirecionamento OAuth com `prompt=select_account`); quem
fechou a gaveta fica na tela (sem loop). Nada de prompt ao carregar (#309) nem `renderButton`. `promptFalhou` em
`lib/auth/google.ts` tem teste unitário; o E2E simula o GIS (gaveta ok → entra; não exibida → redirecionamento).

## 147. Identidade do artista (#323) — 2026-12-07
Migration aditiva `20261207020000_perfil_identidade`: `profiles.moods text[]` (≤5), `soa_como text[]` (≤5) e
`ouca_primeiro uuid → tracks` (on delete set null). Escrita só pelo servidor (`salvarPerfilArtista`), num update separado
do resto do perfil: sem a migration aplicada, bio/Sobre seguem salvos e o aviso diz que a identidade não foi salva; a
leitura (`identidadeDePerfil`) devolve vazio. Moods: lista curada (`MOODS`) + livres, total 5, minúsculas. "Soa como":
nome igual (sem caixa) ao de um artista da radioOn vira link do perfil. "Ouça primeiro": faixa escolhida se ainda
publicada do próprio artista (conferido no servidor), senão a mais tocada. Ordem do painel Artista: Identidade → Ouça
primeiro → Destaques (stories) → Populares → Lançamentos → Playlists (públicas com ≥1 faixa) → Sobre; com até 6 faixas,
uma lista só ("Faixas") no lugar de Populares/Lançamentos.

## 148. Editor de playlist v2 (#337) — 2026-12-07

Substitui o item 2 da #273. Celular: uma coluna (capa grande, título, descrição, "Faixas da playlist" com linhas completas:
nº, capa, título, artista · duração, ⋯ e alça). A lixeira saiu da linha (liberava espaço para o título): remover fica no ⋯
("Remover da playlist") e no deslizar para a esquerda, sempre com "Desfazer" (6 s) no rodapé, que devolve a faixa à mesma
posição com nota/destaque/ocultar. Gaveta "Adicionar músicas" (`PainelInferior`): busca, abas em chips (Sugestões =
clima + gênero predominante + populares; Curtidas; Recentes = histórico local; Tema da semana = faixas das playlists marcadas
na semana, `hub.tema.faixas`), + vira ✓ e tocar de novo tira; as faixas que já estavam na playlist ao abrir não aparecem.
Contador "N adicionadas · faltam X para publicar"; `navigator.vibrate(12)` quando existir. Abre sozinha em rascunho vazio
(só celular). Desktop (≥1024 px): o editor sai da largura de `Tela` (64 rem) e a gaveta vira painel fixo à direita (arrastar
para a lista). Rodapé fixo (acima da navegação e do mini player): barra de progresso até `MIN_FAIXAS_PUBLICAR` e Publicar
só quando atinge. Sem migration nem API nova. E2E: rascunho vazio de demonstração …0702.

## 150. Cartão player por conteúdo (#341, fatia 2) — 2026-12-09

Caminho (b) da análise da 93ª. O navegador do **dono** desenha o cartão (`cartaoSvg` → canvas → JPEG ≤ 300 KB,
`lib/compartilhar/rasterizar.ts`; capas embutidas como data: URL porque SVG como imagem não carrega recursos externos;
o proxy de áudio já responde CORS ao app) quando abre a própria faixa publicada ou playlist pública (`CartaoOgDono`,
em ocioso). `/api/og` (só conta, só o dono) devolve os dados montados no servidor, assina o envio para
`covers/<dono>/og-<alvo>-<id>-<impressão>.jpg` (prefixo que a chave do app já escreve e o proxy já serve com cache público)
e, no PUT, confere chave do conteúdo atual + objeto no bucket e grava `og_path` (migration aditiva `20261209000000`, com
check do formato). A impressão (sha256 de título, nomes, contagem e chaves das capas; `v` versiona o desenho) muda a
chave quando o conteúdo muda, então não há invalidação nem URL em cache velha. A meta lê `og_path` numa consulta à parte
e tolerante (coluna ausente/erro → `/og.jpg`). Itens antigos ganham o cartão na próxima visita do dono (sem script no
Actions: a chave do Actions só escreve em `audio/stream/`). "Baixar cartão"/Instagram de faixa e playlist também desenham
no navegador (antes caíam no `/og.jpg` genérico pelos redirects do #276). Fora desta fatia: álbum, perfil e story.

151. Biblioteca v2 (#321) — 2026-12-10. "Seus gêneros" usa as últimas 500 escutas válidas (% sobre as que têm gênero, até 5); sem escutas, mostra os 5 gêneros mais presentes no catálogo ("Gêneros para começar"). "Sugestões": faixas dos seus gêneros que você não ouviu nem são suas, ordenadas pela ordem do gênero e por curtidas/escutas; sem nenhuma, cai no `recomendar` existente com as não ouvidas (sem IA). O item 5 (grade 2 colunas) foi substituído pela lista com capinha do #338. A seção some quando não há o que sugerir (sem estado vazio).

152. Perfil do artista, fatia 3 (#274) — 2026-12-10. "Ouvintes do mês" conta pessoas diferentes com escuta válida nas
faixas do artista nos últimos 28 dias (janela usual dos serviços de streaming). Lê `listen_events` com service_role no
servidor (o RLS não deixa o visitante ler escutas alheias) e devolve só o número, em cache de 5 min por artista; com 0,
erro ou sem service_role (prévias) a linha some. O topo encolhe por animação ligada à rolagem (`animation-timeline: view()`,
só com suporte e sem "reduzir animações"); o nome vai para a barra superior por IntersectionObserver
(`components/topo-artista.tsx`), em camada só visual (`aria-hidden`; o h1 segue no topo).

153. Desempenho, fatia 1 (#354) — 2026-12-10. Sem migration: (a) `"placement": { "mode": "smart" }` no `wrangler.jsonc`
(gratuito; o SSR faz várias idas ao Supabase em us-west-2 e o Cloudflare pode rodar o Worker perto do banco);
(b) `<link rel="preconnect">` à origem do proxy de áudio no `<head>`; (c) aos 70% da faixa, com reprodução contínua ligada,
o player busca a URL da próxima e pede 1 byte ao proxy (que traz o arquivo ao KV), uma vez por faixa. Custo: no máximo um
GET ao B2 e uma escrita no KV por faixa pulada antes de tocar (faixa que toca já gastaria isso). Itens 3 e 5 da issue
(Cache API do catálogo e do áudio) ficam para quando houver domínio próprio: a Cache API do Workers não funciona em
`*.workers.dev`, onde os dois Workers estão hoje. RUM (`/api/rum`, tabela com retenção) depende de migration, travada
pela Sessão manual item 8. Medição de base (runner em IAD, mediana de 7): TTFB ~85 ms (shell em streaming), resposta
completa ~1,2 s em `/`, `/explorar` e perfil.

## 154. Cache do catálogo em memória do isolate (#354, fatia 3) — 2026-12-10

O OpenNext para Cloudflare usa `incrementalCache` "dummy" quando `open-next.config.ts` não define outro: o
`unstable_cache` do catálogo (60 s, tag `catalogo`) e o dos ouvintes do mês (5 min) não guardavam nada, e cada visita
à Rádio/Explorar refazia ~10 consultas (até 20 mil escutas). Alternativas gratuitas descartadas: KV como
`incrementalCache` (teto de 1.000 escritas/dia no plano grátis, já usado pelo proxy de áudio; 60 s geraria até 1.440
por chave), R2 (serviço/credencial novos) e Cache API (inócua em `*.workers.dev`). Escolha: `memoEmMemoria`
(`lib/cache/memoria.ts`), cache por isolate com leitura compartilhada entre requisições simultâneas, erro não guardado
e limite de entradas. Só dados públicos (cliente sem cookies e contagens). `catalogoMudou` limpa o cache do isolate que
atendeu a escrita (registro em `globalThis`); outros isolates renovam em até 60 s, o mesmo prazo já aceito antes. Cada
leitura real do catálogo registra `[tempo] catalogo Nms` nos Workers Logs (medição do lado do servidor sem dado pessoal;
o cabeçalho Server-Timing não dá para emitir de um Server Component em streaming). Medição após a fatia 2 (runner em
LAX, mediana de 7, resposta completa): `/` 0,71 s, `/explorar` 0,66 s, perfil 0,71 s.

## 155. Placement com região fixa perto do banco (#354, fatia 4) — 2026-12-10
Na 103ª execução o runner caiu na borda de Boston e a resposta veio com `cf-placement: local-BOS`: o Smart Placement não
moveu o Worker (ainda sem dados ou julgou não compensar) e cada página fez as consultas ao Supabase (us-west-2) cruzando o
continente. Mediana de 15 da resposta completa: `/` 0,69 s, `/explorar` 0,71 s, perfil 0,64 s, contra 0,40–0,42 s com o
runner em LAX. Troca: `placement` com `mode: "targeted"` e `region: "aws:us-west-2"` (recurso das configurações do Worker,
sem custo; wrangler 4.170 aceita). Para quem está longe, entra um salto borda → Oregon por requisição de página, mas saem
várias idas e voltas ao banco; estáticos e áudio (proxy) seguem na borda. Reverter: `{ "mode": "smart" }` no
`wrangler.jsonc`. Medir após o deploy: o cabeçalho deve virar `remote-…` e o total cair perto do de LAX.

## 156. Login Google sem gaveta: retorno no nosso domínio (#365) — 2026-12-10
Na aba anônima (sem FedCM) a gaveta do GIS não aparece e o reserva era o `signInWithOAuth` do Supabase: o Google mostrava
"Prosseguir para hxeonkyggmpvvdbajwhr.supabase.co", com cara de golpe. Domínio próprio no Supabase é pago (fora).
Troca: o botão (form) vai direto ao endpoint OIDC do Google com `response_type=id_token`, `response_mode=form_post`,
`prompt=select_account` e `redirect_uri` = `<origem>/auth/google/retorno`. É o mesmo fluxo do GIS em `ux_mode: "redirect"`,
mas sem depender do script nem do botão renderizado pelo Google (que exigiria um segundo toque num botão fora do design
system); por isso o Supabase OAuth fica como último recurso só quando o retorno próprio está desligado, não quando o
script não carrega. CSRF: `state` de 32 bytes num cookie httpOnly (`radioon_google_retorno`, `path=/auth/google`, 10 min,
`SameSite=None; Secure` em https porque o POST vem de accounts.google.com), comparado em tempo constante com o corpo
(o papel do `g_csrf_token`). Nonce: cru no cookie, hash SHA-256 ao Google; `signInWithIdToken` (e `linkIdentity` para
sessão anônima) num helper comum com a gaveta (`lib/auth/google-sessao.ts`). Destino: `safeNext` + fora de
`/auth`, `/api`, `/login`, `/entrar`, `/_next` (senão `/`); `error` do Google (cancelou) volta ao destino sem entrar.
Chave: `RETORNO_PROPRIO_POR_PADRAO = false` até o Julio cadastrar o URI em "Authorized redirect URIs" (em 10/12 o
Google respondeu `redirect_uri_mismatch`); sobrescrita no servidor `GOOGLE_RETORNO_PROPRIO=1|0`. Conferência sem login:
`curl -sL` na URL de autorização com o `redirect_uri` novo e procurar `redirect_uri_mismatch`. Ligar = trocar a constante.

## 157. JS do caminho crítico: sem polyfill de `Buffer` e player cheio sob demanda (Sprint 2026-49, item 1) — 2026-12-10
Medição (build local, JS gzip referenciado pelo HTML; inclui o polyfill `noModule` de 38,5 KB que navegador moderno não
baixa): `/termos` 222,2 → 201,0 KB, `/explorar` ~220 → 207,5 KB, `/` 236,2 → 226,7 KB.
1. `lib/radio/capa-svg.ts` tinha `capaSvgDataUri` (sem uso) com `Buffer.from`; o módulo vai ao cliente por
   `components/capa.tsx`, e o Turbopack injetava o polyfill de `buffer` (~7 KB gz) em toda página. Função removida.
   Regra: código importado por componente cliente não usa `Buffer`/`node:*` (usar `btoa`/`TextEncoder`).
2. `PlayerCheio` (tela cheia, fila, compartilhar, reações) saiu do import estático do `PlayerProvider` (layout): agora
   `next/dynamic` com `ssr: false`, montado na 1ª abertura (mesmo padrão do `PainelEq`). Para o toque não esperar rede,
   o chunk é pré-carregado quando a 1ª faixa começa (só dá para abrir o player com faixa atual).
Restante do layout é runtime do React/Next (react-dom ~70 KB, next ~35 KB, polyfill de `process` do próprio Next) e
não sai sem trocar de framework. Fontes: a mono já não é pré-carregada (2 WOFF Geist ficam).

## 158. Rodízio de bios e de playlists sem migration (#271, itens 5 e 6) — 2026-12-11
Itens 1–3 da #271 (stories 24 h, Arquivo, Destaques) precisam de migration e esperam o item 8 da Sessão manual; 5 e 6
saem só com o que o banco já tem. Regras puras em `lib/rodizio.ts` (mulberry32 + sorteio ponderado Efraimidis–Spirakis).
1. **Bios (Home e Explorar):** semente = instante do servidor (`agora`), igual no SSR e na hidratação e diferente a cada
   visita. Peso 1; artista cadastrado há ≤ 14 dias (`profiles.created_at`) ×3; faixa publicada nos últimos 7 dias ×2.
   "−peso para bios já vistas" = as vistas são sorteadas à parte, depois das não vistas (mantém a regra anterior).
   Seguidos com story novo e o boas-vindas continuam na frente.
2. **Hub de playlists:** "Recém-publicadas" (`published_at`, sem ela `created_at`, últimas 72 h; aparece com 1 só) e
   "Da comunidade" (≥ 3): peso 1 + 2·ln(1+salvamentos) + ln(1+escutas), escutas = soma das escutas das faixas da
   playlist (não há escuta por playlist). A cada 3ª posição (~30%) entra uma playlist de playlister com pouca audiência
   (salvamentos + seguidores na metade de baixo), sorteada sem peso. Semente = janela de 10 min (o catálogo fica em
   cache do isolate), sem repetir as Recém-publicadas.

## 159. Ciclo de vida, fatia 1: stories 24 h e Arquivo (#271, itens 1–3) — 2026-12-11
Migration aditiva `20261211000000_ciclo_de_vida.sql`, numa só vez para as três fatias (evita outra rodada do `migracao`):
1. **Stories 24 h:** `ATIVO_MS` 7 d → 24 h. Policy restritiva de leitura: vencido só aparece ao autor, salvo story de bio,
   da plataforma ou em destaque. Sem DELETE nem job: o "arquivar" é só a leitura que muda (reversível).
2. **Arquivo do dono:** Minha rádio separa "no ar" e "Arquivados" (só o dono vê); o perfil público mostra só os no ar.
3. **Destaques** (`story_highlights` + `story_highlight_items`, leitura pública, escrita só pelo servidor) e
   **`playlists.archived_at`** (policy restritiva: arquivada só para o dono) já entram no banco; telas na fatia 2
   (criar destaque a partir do Arquivo, linha de Destaques no perfil, arquivar/republicar playlist no ⋯ e aba Playlists do
   Arquivo). Atenção na fatia 2: consultas com service_role (catálogo da Rádio) precisam filtrar `archived_at is null`.

## 160. Ciclo de vida, fatia 2: Destaques e playlist arquivada (#271, itens 2–4 e 7) — 2026-12-11
1. **Destaques:** server action `destacarStories` (app/minha-radio/actions.ts), não rota de API: `getSessionRole`, service_role
   confere que todos os stories são do autor e não ocultos; mesmo nome (sem diferença de maiúsculas/espaços) = mesmo destaque.
   Sem remover destaque nesta fatia (seria DELETE; se pedirem, migration aditiva com `hidden_at`). "Novo destaque" no
   Arquivo da Minha rádio; linha "Destaques" (círculos, abre no visualizador padrão) no perfil público, logo abaixo de Seguir.
2. **Playlist arquivada:** `arquivarPlaylist(id, bool)` pelo cliente do dono (RLS de update); ⋯ da playlist com
   Arquivar/Republicar; Apagar abre painel "Isso não pode ser desfeito. Prefere arquivar?" (item 4). Catálogo
   (`lerPlaylists`, inclusive service_role), `listarPlaylistsPublicas` e Biblioteca filtram `archived_at is null`; o dono vê a
   arquivada em Perfil › Playlister › Arquivadas e na própria página (chip "Arquivada · só você vê"; sem gerar cartão OG).
3. **E2E** `e2e/ciclo-de-vida-mobile-visual.spec.ts` com o demo (destaque "Bastidores" de Clara Sintonia; story arquivado e
   playlist "Verão que passou" da Lia). "Apagar some de todas as listas" já era coberto (#301).

## 161. Cartão player de álbum e perfil (#341, fatia 3) — 2026-12-11

1. **Migration aditiva** `20261212000000_og_path_album_perfil`: `albums.og_path` e `profiles.og_path` com check por alvo
   (`og-album-` / `og-perfil-`). Sem grant de update para authenticated: grava só o servidor (`app/api/og`, service_role,
   filtrando pelo dono). `TABELA_OG` em `lib/compartilhar/og.ts` mapeia alvo → tabela/coluna do dono.
2. **Álbum:** capa da 1ª faixa publicada (ordem `track_no`), "artista · ano" (ano de `created_at`); sem faixa publicada, sem cartão.
   Gerado quando o dono abre o álbum (`MenuDono cartaoOg="album"`).
3. **Perfil:** foto própria (chave do bucket via proxy, CORS ok) ou do Google (CORS `*`); sem foto, inicial do nome no círculo.
   Papel Artista (tem faixa publicada) ou Playlister; até 3 gêneros. Gerado quando o dono abre o próprio perfil público
   com faixa ou playlist; perfil público desligado → prévia volta a `/og.jpg`.
4. `imagemOg` passa a conferir que a chave gravada pertence ao dono do item (`chaveOgDe`) antes de usá-la como og:image.
5. Smoke em produção (11/12, UA facebookexternalhit): playlist "Play - JB" e perfil já devolvem og:title/description/url e
   `og:image` = `/og.jpg` (200); o cartão por conteúdo aparece depois da 1ª visita do dono após o deploy.

## 162. RUM próprio e painel em /diagnostico (#354, fatia 5) — 2026-12-11

1. **Coleta** (`lib/rum/cliente.ts`, montado no layout por `components/rum.tsx`): 50% das visitas (`AMOSTRAGEM`), uma
   amostra por carregamento: TTFB (`responseStart`), FCP, LCP e "som" = do pedido de play até `play()` resolver, só na 1ª faixa
   carregada da visita (registrado em `carregarETocar` do player). Envio único por `sendBeacon` ao esconder a aba/`pagehide`.
   Rota normalizada sem id (`/faixa/[id]`…; desconhecida → `/outras`).
2. **Gravação** (`app/api/rum`, pública de propósito; em `PUBLICAS_OK` da auditoria e na lista de escritas auditadas):
   mesma origem, corpo ≤ 1 KB validado (ms 0–60 000), limite de 10/min por IP na memória do isolate (melhor esforço; o IP não
   é gravado). País por `cf-ipcountry`, borda por `getCloudflareContext().cf.colo`. Sempre 204.
3. **Tabela** `rum_amostras` (migration `20261212010000`): sem coluna pessoal; RLS com select `using (false)` para anon e
   authenticated; escrita e leitura só com service_role. Retenção de 30 dias **na leitura** (sem DELETE, regra das travas);
   o volume é pequeno (≤ 1 linha por visita amostrada). Se crescer, propor limpeza com aprovação.
4. **Painel** em `/diagnostico`: mediana / p75 de resposta (TTFB) e som, por país (BR, US, PT, outros) e por tela, com
   `Ajuda` "Como ler". Server-Timing por consulta fica para a próxima fatia.

## 163. Tempo de cada consulta ao Supabase (#354, fatia 6) — 2026-12-11
Server Components em streaming não emitem cabeçalho depois do início da resposta (DECISIONS 154), então o "Server-Timing
por consulta" vira duas peças: (1) `lib/supabase/tempo.ts` `fetchMedido`, passado em `global.fetch` dos clientes do
servidor (`server.ts`, `admin.ts` e o cliente público do catálogo), registra no log `[tempo] consulta rest:tracks GET 200
124ms` (Workers Logs; só tabela/função/serviço, sem query string, ids ou e-mail; rótulo fora de `[a-z0-9_]` vira `?`);
(2) o `proxy.ts`, que responde antes do streaming, emite `Server-Timing: auth;dur=…;desc="sessao|sem sessao"` com o tempo
da renovação da sessão (visível no DevTools e em `PerformanceNavigationTiming.serverTiming`). Sem migration; RUM não guarda
o Server-Timing (exigiria coluna nova). Volume de log: ~1 linha por consulta, dentro do grátis dos Workers Logs no beta.
164. **Ranking de playlists por escutas válidas em 30 dias** (Sprint 2026-51, item 4; revisa a 26). `radio.playlists`
deixa de ser "as 8 criadas na semana" e passa a ser todas as públicas não arquivadas, ordenadas no servidor pela soma das
escutas válidas (`listen_events.is_valid`, já lidas via service_role em `lerAgregados`) das faixas de cada uma nos
últimos 30 dias (`JANELA_RANKING_PLAYLISTS`); empate: mais faixas, depois mais recente. Usam a ordem: carrossel
"Playlists" do Explorar ("As mais ouvidas do mês"), a busca do Explorar (antes só achava entre as 8 da semana) e a
vitrine de playlists do perfil. Sem migration nem consulta nova (a leitura de até 20 mil escutas já existia). Removido o
código morto `rankPlaylists`/`listarPlaylistsPublicas` (nº de faixas). Reverter: passar `SEMANA` como janela.
165. **Remover destaque** (Sprint 2026-51, item 5; #271). Sem DELETE (trava): migration aditiva `20261214000000` com
`story_highlights.hidden_at`; policy restritiva esconde destaque removido de todos (anon/authenticated) e outra, também
restritiva, só libera story vencido ao público por um destaque não removido (soma-se à de `20261211000000`, sem DROP).
Server action `removerDestaque(id)` (service_role, confere `author_id` da sessão). UI: "Seus destaques" no Arquivo de
Minha rádio (chip com ×, painel de confirmação "Remover do perfil"/"Manter"); os stories ficam em Arquivados. Mesmo nome
depois de remover cria destaque novo (não reaproveita o removido). Antes da migration aplicada, `destacarStories` lê sem
`hidden_at` (tolerante). RLS coberta em `tests/rls-anonimos.test.ts`; E2E no spec de ciclo de vida (demo "Turnê").

145 (adendo, 2026-12-14). **Next 16.5.1 validado no Worker.** PR agrupado do Dependabot #381 (next/eslint-config-next 16.5.1,
`@opennextjs/cloudflare` 1.20.20 e 8 patches/minors) refeito sobre a `main`: `opennextjs-cloudflare build` ok e `wrangler dev`
local com `/api/health`, `/`, `/explorar`, `/termos` e `/entrar` em 200 (Supabase falso, erros de rede esperados). 16.5.0 segue
em `QUEBRADAS`. Se o deploy der 500, reverter o commit (como no #330) e acrescentar 16.5.1 à lista.

## 166. Correções do teste de 14/12 (#385, fatia 1) — 2026-12-14

**Tela apagada.** O reforço da normalização (> 1) deixou de montar o grafo Web Audio: com EQ plano o som vai direto
pelo `<audio>` (só atenua), porque o Android pode suspender o AudioContext com a tela apagada e calar a faixa no meio. Com
EQ ativo o grafo continua e é retomado em `statechange`/`visibilitychange`/`play`. Troca de faixa: `cache.peek()` devolve
a URL já preparada sem rede (troca de `src` e `play()` na mesma volta do `onEnded`); com a aba oculta a próxima é preparada
já, não só aos 70%. `mediaSession` ganhou `playbackState`, `setPositionState` e `seekto`. Pausas não pedidas (meio da faixa,
troca que esperou rede, `play()` recusado) ficam nas últimas 10 do aparelho (`/diagnostico`, com o passo de tirar o Chrome
da otimização de bateria) e vão por beacon ao `/api/rum`, que só loga `[pausa]` (Workers Logs; sem banco nem dado pessoal).
**Telas.** Gaveta Compartilhar em portal no `<body>` (`SobreTudo`, z 60) e o mini player some enquanto aberta (fora do
player cheio, que é `<dialog>` na camada superior). Criar › Playlist cria/reaproveita o rascunho ao abrir e faz `replace`
para o editor. Topo: foto 40 px (alvo 44) com a base na base do texto "radioOn" (246/270 da imagem). "Meus envios" saiu
da Biblioteca, do menu e do perfil (a rota fica, sem links, para o Desfazer de quem apaga pela página do item); o perfil
mostra "Suas faixas" com capa e ⋯ (editar título, compartilhar, apagar). Sem linguagem de arquivo: "Arquivadas" → "Fora do
perfil", "Arquivar" → "Tirar do perfil", stories "Arquivados" → "Anteriores". Menu: topo com foto, nome e pontos (mesma
janela de 500 lançamentos do perfil), Seu perfil, Seguindo, Configurações, Instalar (só se não instalado), Privacidade ·
Termos pequenos e Sair. Cartão por conteúdo (item 2): fica para a fatia 2 (gerar no Actions); a chave já muda com o
conteúdo (impressão no nome do arquivo), então `?v=` é desnecessário.

## 167. Cartão player gerado no Actions (#385, item 2b) — 2026-12-14

Com UA de WhatsApp e facebookexternalhit, a faixa e a playlist reais ainda serviam `/og.jpg` mesmo depois de o dono abrir as
páginas: o caminho do navegador (decisão 150) não gravou `og_path` (causa não observável sem os logs; o caminho fica como
está e continua valendo mais). Agora o `transcodificar.mjs` (já agendado a cada 30 min, com `SUPABASE_DB_URL` e a chave de
escrita restrita a `audio/stream/`) chama `scripts/cartoes-og.mjs`: monta o mesmo `cartaoSvg` para toda faixa publicada,
playlist pública (não arquivada), álbum com faixa publicada e perfil com faixa/playlist pública; capas lidas do bucket com
a chave de leitura e embutidas como data: URL; `sharp` → JPEG ≤ 300 KB em `audio/stream/og/<alvo>-<id>-<impressão>.jpg`
(o proxy já serve esse prefixo) e grava `og_auto` (migration aditiva, check do formato; sem grant para o app). Item sem
mudança é pulado sem tocar no bucket; teto de 40 por execução (cota Classe B). A impressão no nome muda a URL quando o
conteúdo muda, o que fura o cache do WhatsApp sem `?v=`. Sem secret, chave ou workflow novos (workflow protegido intocado).

## 168. Checkpoint de design da #386 — 2026-12-15

A #386 pede aprovação do Julio antes de implementar. Os protótipos vivem numa rota de app (`/prototipo/386`, `notFound()` quando
`ehProducao()`; `robots: noindex`), com dados fictícios e sem gravar nada, para que os prints saiam do mesmo design system e
os 3 temas do app real (spec `e2e/prototipo-386-mobile-visual.spec.ts`, 360 px e 1280 px; `PRINTS_DIR` grava em disco). As
peças novas já nascem reaproveitáveis: `components/envio/partes.tsx` (BarraEtapas, OndaArquivo, GrupoChips, PreviaNaRadio,
PreviaCartao com o mesmo `cartaoSvg` do compartilhamento) e `components/capa-vinil.tsx` (capa quadrada parada; disco atrás
que desliza e gira só tocando, reflexos que giram junto para o movimento aparecer com o rótulo atrás da capa). Na
implementação a rota e a spec de protótipo saem; a onda real vem dos picos do arquivo (Web Audio no aparelho).

## 169. Checkpoint de design da #387 — 2026-12-15

Mesmo formato da 168: `/prototipo/387` (404 em produção, noindex), dados fictícios, prints a 360 px e desktop nos 3 temas
(`prints/387`). Figurinhas do pacote radioOn são **SVG puro** (`components/figurinhas/pacote.tsx`): o mesmo desenho aparece na
tela e, na implementação, vira pixels da publicação (serializar → Image → `drawImage`, com as fontes embutidas), sem segunda
versão em canvas; cores são constantes que espelham a marca porque o story é igual para quem vê em qualquer tema. Títulos
cortam por estimativa de largura (`caber`), já que SVG não quebra linha. Editor: Aa abre digitação direto no palco (textarea
transparente com `field-sizing: content`, sem modal), estilos e cores em barras deslizantes, tamanho em controle vertical;
gestos escrevem o `transform` direto no nó e o estado só muda ao soltar (60 fps sem re-render por quadro); lixeira na faixa
inferior (86%), Desfazer com pilha de 30; teclado como alternativa ao gesto. Ícones: Phosphor 2.1.10 (MIT, conferido no
LICENSE do pacote), exports `*Icon`, `optimizePackageImports` no `next.config.ts` (não está na lista padrão do Next); mapa de
93 ícones lucide em `lib/icones/mapa-phosphor.ts` (regular no geral, fill no estado ativo, duotone só em ilustração).

## 170. #386 em produção: envio em etapas, editor inline e player com vinil — 2026-12-15

Aprovado pelo Julio em 15/12 13:39 UTC, com ajuste: esconder a navegação inferior no envio e no editor de playlist com o
teclado aberto. Leitura adotada (mais segura e reversível): em `/enviar` a navegação some sempre (o fluxo tem X e
Voltar/Continuar fixos); em qualquer tela com `[data-nav-teclado]` (hoje o editor de playlist) ela some enquanto um campo
de texto está focado num aparelho de toque (`pointer: coarse`). A altura vira a variável `--nav-h` (globals.css), usada pelo
mini player, pelo rodapé do editor, pelo rodapé do envio e pelo `padding-bottom` do layout. A volta da navegação espera
300 ms: sem isso o toque que fecha o teclado (ex.: "Adicionar") perdia o clique porque o rodapé subia no meio do gesto.
Envio: `components/upload-form.tsx` reescrito sobre `components/envio/partes.tsx`, mesmas rotas de antes. Rascunho (textos e
escolhas; arquivos não) em `localStorage` `radioon:rascunho-envio:v1`, lido com validação (`lib/storage/envio-etapas.ts`) e
apagado ao publicar. Onda e duração reais: `OfflineAudioContext` a 3 kHz (25 MB de MP3 cabem em ~40 MB), plano B com a onda
da semente e a duração pelo `<audio>`. Capa: `RecorteFoto` (JPEG quadrado), prévia do cartão por data URL (SVG em `<img>`
não carrega `blob:`). EP: formato EP/Álbum escolhido pelo artista, lista com alça (arraste e setas), título na linha, tirar.
E2E: cookie de teste `radioon_demo_envio=1` (só fora de produção) abre /enviar como artista; as rotas são simuladas no
Playwright (`e2e/envio-etapas-mobile-visual.spec.ts`). Protótipo `/prototipo/386` e sua spec removidos.

## 171. #387 fatia 1: editor de stories v2 em produção — 2026-12-15

Aprovado pelo Julio em 15/12 13:39 UTC. `components/editor-story/editor.tsx` passa a ter uma **cena** única (textos, foto,
música, figurinhas) com Desfazer de até 30 passos (`empilhar` em `lib/stories/figurinhas.ts`; o fundo fica fora, deslizar já
é reversível; a digitação conta como um passo). Gestos escrevem `left/top/transform` direto no invólucro `[data-alvo]` e o
estado só muda ao soltar; a lixeira só re-renderiza quando muda de estado. Texto: `PainelTexto` (modal com "Escreva…") deu
lugar ao `ModoTexto` sobre o palco (textarea transparente na medida real, estilos Clássica/Forte/Máquina/Marca-texto e cores
em barras, alinhamento no topo, tamanho vertical = `escala`); o campo `destaque` virou o estilo "marca" (`temDestaque`).
Figurinhas: o pacote radioOn (SVG) substitui as pílulas de texto e `figurinha.ts` (canvas). Ao publicar, o SVG que está no
palco é serializado, recebe `@font-face` da Geist/Geist Mono em data URL (lidos das regras do next/font; sem elas, fonte do
sistema) e `var(--font-*)` trocado pela família real, vira `Image` e é desenhado no canvas com a mesma sombra. A capa entra
como data URL JPEG 320 px (`capa.ts`), porque SVG como imagem não carrega endereço externo. Cartão de música em 3 tamanhos
(escolha no passo do trecho); tocar troca a cor. "Tocando agora" usa a faixa do player (só aparece com uma tocando).
**Fora desta fatia:** enquete (exige votos: migration + API) e contagem regressiva (precisa de data e contar ao vivo no
visualizador; numa imagem estática fica velha), que irão como figurinhas interativas sobre a imagem; troca lucide →
Phosphor no resto da plataforma (fatia própria; o editor já usa Phosphor). Protótipo `/prototipo/387` e sua spec removidos.

## 172. #387 fatia 2: ícones Phosphor em toda a plataforma — 2026-12-15

Contexto: a #387 pede Phosphor Icons (MIT) no lugar do lucide em toda a plataforma, com mapa de equivalência. Decisão: troca
mecânica pelo mapa `lib/icones/mapa-phosphor.ts` (agora 108 nomes; novos: AudioLines/AudioWaveform → Waveform, Disc3 →
VinylRecord, Drum → Metronome (o Phosphor não tem bateria), MicVocal → Microphone, Music2 → MusicNote, Piano → PianoKeys,
Type → TextT, mais Car, CloudCheck, CloudRain, Moon, Sun e Target). O import mantém o nome antigo como apelido
(`HouseIcon as Home`) para o diff ficar só no import e nos estados. Pesos: `fill` onde o lucide usava `fill-*` (botões de
tocar, pular, destaque, salvo, curtido), na aba atual da nav inferior e nas reações ligadas do player cheio; `bold` no check
de seleção (era `strokeWidth 2.5`). O `ml-*` que centrava o Play do lucide saiu (o triângulo do Phosphor já é centrado).
Server component importa de `@phosphor-icons/react/ssr` (o pacote principal usa contexto React, só cliente); os dois entram
em `optimizePackageImports` (build sem ícones não usados). O lucide punha `aria-hidden` sozinho; o Phosphor não, então todo
ícone sem rótulo recebeu `aria-hidden="true"` explícito. `lucide-react` saiu do package.json. E2E novo
`e2e/icones-phosphor-mobile-visual.spec.ts` (nav nos 3 temas: viewBox 256, nenhum `svg.lucide`, aba atual preenchida).

## 173. #387 fatia 3: enquete e contagem regressiva como figurinhas interativas — 2026-12-15

Contexto: desenhadas na imagem, a enquete não receberia votos e a contagem ficaria parada (171). Decisão: migration aditiva
`20261215010000` com `stories.interativo` (jsonb, check de objeto) e `story_enquete_votos` (PK story+pessoa, `opcao` 0/1,
RLS: cada um lê só o próprio voto; sem policy de escrita). Uma figurinha interativa por story, com a posição do palco
(1080 × 1920) e a cor; o editor manda o objeto no `POST /api/stories`, validado por `parseInterativo` (só campos conhecidos;
enquete com 2 opções de até 24 caracteres e pergunta opcional de até 60; contagem com nome de até 32 e data no futuro, em até
1 ano). Não vira pixels: o visualizador desenha o mesmo SVG do pacote (`FigurinhaEnquete`/`FigurinhaContagem`) num retângulo
9:16 igual ao da imagem `object-contain`, com botões transparentes sobre as opções. `GET/POST /api/stories/[id]/enquete`: o
story é lido com o cliente de quem pede (a RLS decide se ele o vê), voto e contagens pelo service_role, `sessaoOuAnonima`
(anônimo vota, como curtir), primeiro voto vale (`ignoreDuplicates`). Resultado só depois de votar (ou para o dono). Contagem
conta ao vivo (`useAgora`, 1 s). Antes da migration, as leituras caem para as colunas antigas (`comInterativo`); publicar com
interativo falha até ela ser aplicada. Demo: enquete no story "Bem-vindo à rádio" e contagem no destaque "Bastidores".

## 174. #398 fatias 1–2: identidade intuitiva (papéis como conquistas, sem barreira) — 2026-12-15

`lib/identidade/papeis.ts` (puro): todo mundo é Ouvinte; Playlister = playlist pública não arquivada **ou** `role = curator`;
Artista = faixa publicada (sem `deleted_at`) **ou** `role = artist`. O `role` conta como conquista por compatibilidade (o 1º
envio já troca para `artist` no servidor; quem escolheu papel na tela antiga não perde o selo). `lib/identidade/queries.ts`
faz duas contagens `head` com o cliente do usuário (RLS). Gaveta: papel mais alto sob o nome, sem pontos (o saldo segue na
aba Ouvinte do perfil); `getResumoConta` deixou de ler o `points_ledger` (uma consulta a menos por página). Selos com ícone
(`components/selos-papel.tsx`, `ChipStatus`) no perfil próprio (com Ouvinte) e no público (só conquistas). Stories:
`podePublicarStory` aceita as conquistas; a API e `/stories/novo` só consultam as contagens quando o `role` não basta; sem
permissão, `/stories/novo` mostra frase + "Criar playlist"/"Enviar música" (antes: redirect a `/onboarding`). Tela de escolher
perfil e sua ação (troca livre de papel com service_role) removidas; `/onboarding` → `/` em `next.config.ts` (`/onboarding/gostos`
fica, sem link). Programação por horário segue exclusiva de `curator` (ação sem papel volta a `/biblioteca`). "Curador
oficial/Curadores oficiais" → "Playlister(s) oficial(is)"; "curadoria" (o ato) fica. Fatia 3 pendente: aviso único "Agora
você é Playlister/Artista" (sincronizar `role` = papel mais alto no momento da conquista e usar a transição como gatilho) e a
confirmação do nome artístico no 1º envio.

## 175. #398 fatia 3 — celebração e nome artístico (2026-12-16)
Aviso "Agora você é Playlister/Artista" com o selo (`components/aviso-conquista.tsx`, montado pela gaveta): os papéis vêm
derivados do servidor (`getResumoConta` → `papeis`, `id`); o aparelho guarda os já vistos em `radioon:papeis:<id>` e
`novaConquista` (pura, testada) só avisa papel novo. 1ª leitura no aparelho só registra (quem já era artista não recebe
parabéns atrasado). Por aparelho, não por conta: sem migration nem escrita no banco; trocar de aparelho não repete porque a
1ª leitura não avisa. **Não** sincronizamos `role = curator` ao publicar playlist (o previsto na f1–2): a derivação já basta para
selos e stories e evita escrita com service_role; o `role` segue só para compatibilidade e a programação por horário.
Nome artístico: no 1º envio (ouvinte), campo "Nome artístico" na etapa Áudio (preenchido com o nome atual, obrigatório);
as rotas de envio validam (`nomeArtisticoValido`, 1–80 como o check da coluna) e gravam `display_name` na mesma escrita que
troca o `role` para `artist` (`ativarArtista(..., nome)`), só se a troca ocorrer. Ao concluir o 1º envio o formulário chama
`router.refresh()` para o topo reler os papéis e mostrar o aviso. E2E: cookies de teste `radioon_demo_menu=ouvinte|playlister`
e `radioon_demo_envio=ouvinte` (só fora de produção).

## 176. #404 fatia 1 — navegação limpa (2026-12-16)
Link do Player On (`/faixa/<id>?de=radio`): o `proxy.ts` redireciona pessoas (307) para `/?tocar=<id>`; robôs de prévia
(UA de WhatsApp, redes, buscadores, UA vazio; `lib/compartilhar/link-radio.ts`, testado) recebem a página com a meta OG.
Na Rádio, a faixa vai ao topo do Player On com o play em destaque (sem autoplay: 1 toque toca). Camada única de áudio
(`lib/player/camada-audio.ts`): o player principal e as prévias (trecho do story, gaveta de música do editor) se registram;
prévia que toca pausa a principal e a devolve só ao ser liberada (fechar), não ao pausar (segurar o story); prévia
liberada não toca mais (corrige o áudio solto quando a URL chegava depois de fechar o story); entre abas, BroadcastChannel
`radioon-audio` pausa as outras sem devolver. Pontos saem da interface (servidor e ledger intactos). Biblioteca sem "+"
(regra "Telas de consumo" do CLAUDE.md atualizada). Menu: carrossel de conexões via `/api/conexoes` (sessão; RLS de
follows), carregado só na 1ª abertura. Player cheio: vinil central com a capa como selo, 10 s por volta, sem giro com
reduzir movimento (`.vinil-giro`); player congelado até haver dados de uso. Topo: avatar 30 px e ☰ 22 px na base do texto
"radioOn" (246/270 da logo). Fatia 2: "Recompensas" (tabela de interesse com RLS = migration aditiva).

## 177. #404 fatia 2 — Recompensas sem promessa (2026-12-16)
Menu ganha "Recompensas" (selo "Novo" até a 1ª abertura, por aparelho em `radioon:recompensas-visto`), que abre folha curta
("Em breve: apoie os artistas que você descobriu" + "Quero participar"); sem dinheiro nem pontos. Interesse em
`recompensas_interesse` (migration aditiva `20261216000000`, 1 linha por conta; RLS: insert/select só o próprio, anônimo não
grava; sem update/delete). Rota `/api/recompensas` (GET/POST, sessão; 23505 = já na lista). Total só no `/diagnostico`
(service_role). Até a migration ser aplicada, o POST responde 503 e a folha mostra "Tente de novo". A #399 (Pontos v2) segue
pausada e passa a partir desta decisão: pontos fora da interface; o ledger continua registrando.

## 178. #413 — Recompensas como vitrine; futuro painel do fã (2026-12-16)
Ajuste do Julio na #404 (16/12 20:02 UTC): a folha não explica logística (sem taxa, Pix, intermediário nem "como funciona").
Conteúdo: título curto ("Vem aí" + selo "em breve") e 3 linhas com ícone Phosphor (SealCheck, HandHeart, Sparkle):
"Descubra primeiro" (100 primeiros ouvintes ganham o selo Descobridor), "Apoie quem você curte" (um toque, direto para o
artista) e "Acesse extras" (versões e bastidores para quem apoia). "Quero participar", selo "Novo" e contador no
`/diagnostico` seguem da decisão 177. Quando o apoio/moeda v2 lançarem (#414, pausada), esta mesma tela vira o painel do fã:
selos, apoios feitos e extras liberados.

## 179. #405 fatia 1 — checkpoint de design do Perfil v2 (2026-12-16)
Telas antes do banco: `/prototipo/perfil-v2` (`notFound()` em produção, `noindex`; `?ver=dono`, `?aba=`) com dados de
demonstração, nada grava. Perfil por aba (Ouvinte, Artista, Playlister) só em linhas de fotos redondas e capas (Prateleira +
Trilho); Top 5 com o número sobre a capa; gêneros em chips. Dono: toca no nome, cidade ou frase para editar no lugar
(Enter/sair salva, Esc desfaz), aviso discreto "Salvando… / Salvo" que some; interruptor "Mostrar meu perfil de ouvinte"
(padrão ligado). Links: um campo "Adicionar link ou @…"; `lib/perfil/links.ts` reconhece Instagram, YouTube, Spotify,
TikTok, SoundCloud, Bandcamp ou site (só https, sem credenciais, até 6, sem repetir), @ sozinho = Instagram; ícones Phosphor
(Bandcamp em SVG da marca, CC0); reordenar arrastando ou com as setas no puxador. Implementação real (migration aditiva dos
links atuais de `sobre`, autosave no servidor, Fãs só com perfil de ouvinte público, formulários das outras telas) só depois
do "aprovado" na #405. No toque, arrastar precisa de pointer events na implementação real (o drag HTML5 não funciona no toque).

## 180. #406 fatia 1 — checkpoint de design dos painéis do dono v2 (2026-12-16)
Telas antes dos dados: `/prototipo/painel-v2` (`notFound()` em produção, `noindex`; `?aba=`) com demonstração. Leitura
estatística sem metas, pontos nem caixas de explicação. Ouvinte: horas da semana com ▲%, colunas de minutos por dia, rosca
de gêneros, fotos dos artistas mais ouvidos com % do tempo, barra única "de onde vem" (Rádio/Playlists/Busca/Stories) com
legenda em texto, capas da semana com "N×", stories só em números. Artista: anel "perfil N%" com ícones (feito = ✓; falta =
borda tracejada que leva à ação), anéis de ouvintes e reproduções, faixa top em capa grande, origem dos ouvintes, Fãs,
evolução por dia. Playlister: escutas geradas e salvamentos, playlist em alta, crescimento por dia, artistas que ajudou a
descobrir (+N), faixas que seguram o ouvinte (% até o fim) e "Nova" no fim do trilho de playlists (Perfil do dono pode
convidar a criar, #404). Cores da barra de origem: destaque, ok, erro, texto-2 (o destaque-2 é âmbar demais para distinguir).
E2E com axe usa reduzir movimento (o indicador das abas deslizando dava contraste falso no meio da transição).

## 181. #405 fatia 2 — perfil público v2 com dados reais (2026-12-17)

Aprovado pelo Julio em 17/12 com ajustes: Seguir (destaque), Tocar e Compartilhar logo abaixo da frase, com os ícones
das redes em seguida; linha sem dado não aparece; abas só dos papéis que a pessoa tem (um papel só: sem barra). Abas
por conteúdo (`abasPublicas` recebe a contagem de linhas por papel). Ouvinte: artistas preferidos e Mais tocadas (top 5
numerado) das escutas válidas de 90 dias, Seguindo e Gêneros. Artista: o conteúdo de antes (#323) + Fãs (quem mais ouviu
em 90 dias, só com lado de ouvinte público), Playlists com o artista, Artistas que segue, Playlists que curte (salvas),
Sobre sem as redes (viraram ícones). Playlister: Playlists, Artistas que curte (os que mais aparecem nas playlists) e,
se não for artista, Playlists que curte. "Playlisters que indica" fica de fora (não existe o dado). Leitura com service_role
(o RLS não deixa ler escutas/seguidos/salvas alheios), cache de 5 min por isolate; sem service_role, linhas vazias.
Privacidade: o interruptor existente `mostrarOuvindo` (padrão ligado, nenhuma tela o usava) virou "Mostrar meu perfil de
ouvinte"; desligado esconde artistas, músicas, Seguindo e gêneros e tira a pessoa de Fãs (perfil privado continua
escondendo tudo). Perfil só de ouvinte passa a existir quando tem alguma linha (antes, 404). Links: os 4 campos atuais
do Sobre viram ícones via `reconhecerLink`; a migration de links (6 redes, ordem) e a edição no lugar ficam para a fatia 3.

## 182. #405 fatia 3 — edição no próprio perfil e links inteligentes (2026-12-17)

Ajustes do Julio (17/12 15:18–15:19): visão do dono = pública + botão discreto "Editar perfil" (sem lápis); no modo
edição nome, cidade/país (um campo, "Recife, Brasil"; a última vírgula separa o país), frase, sobre e moods (artista)
ficam editáveis no lugar e cada campo salva ao sair (server action `salvarCampoPerfil`, um campo por vez, validado em
`lib/perfil/edicao.ts`, grava só na linha da sessão com service_role); "Pronto" sai e recarrega. Links sempre como
ícones grandes; no modo edição, "+" abre gaveta (`PainelInferior`) para colar link ou @; segurar 600 ms tira; arrastar
reordena (pointer events; teclado: setas movem, Delete tira). Perfil incompleto: só no modo edição, ícones discretos
do que falta (foto, frase, cidade, links, sobre). Migration aditiva `profiles.links jsonb` (nula, até 6 URLs): o
validador de migrations não aceita UPDATE nem NOT NULL, então não há backfill — coluna nula lê os 4 `link_*` antigos
e a primeira edição grava a lista. O formulário antigo de /minha-radio deixa de editar links. Rota `/prototipo/perfil-v2`
apagada (o componente fica até a #406 fatia 2, que ainda o importa). Dono só ouvinte vê o próprio perfil mesmo sem
linhas. E2E: cookie `radioon_demo_perfil` faz da Lia Norte a dona em /perfil (só fora de produção; nada grava).

## 183. #406 fatia 2 — painéis do dono só com estatística (2026-12-17)

Ajustes do Julio (17/12 15:17 e 15:19): abas Ouvinte/Artista/Playlister de `/minha-radio` são só estatística (números,
gráficos, fotos e capas com valor); sem metas, frases, ajuda nem botões; abas só dos papéis conquistados (Ouvinte é a
base; um papel só = sem barra, `AbasPerfil`); bloco sem dado some (`lib/perfil/painel.ts`). Ouvinte: horas da semana
(▲▼ contra a anterior), faixas diferentes, dias seguidos, minutos por dia, rosca de gêneros, artistas mais ouvidos com %
e faixas da semana (N×). Artista: anéis da semana, "em playlists", faixa top, Fãs (mesma consulta do perfil público,
`ladoPublicoV2`) e evolução da semana. Playlister: escutas geradas, salvamentos, playlist em alta, capas com escutas
(com 2+ playlists) e artistas que ajudou a descobrir. Sem dado no banco hoje, ficam de fora: "de onde vem/vêm"
(origem da escuta), "faixas que seguram o ouvinte" e números dos stories. A gestão (Suas faixas com ⋯, Suas playlists,
Fora do perfil, Meus stories com Anteriores e destaques, formulários de perfil de artista e de ouvinte) saiu das abas e
fica abaixo delas (`seus-conteudos`), sem caixas de ajuda; o anel "perfil N%" virou os ícones do modo Editar (#405).
Removidos: "Primeiros passos" (`TrilhaArtista`), convites das abas não conquistadas, protótipos `/prototipo/painel-v2`
e `perfil-v2`. O lápis do cabeçalho leva ao próprio perfil público (edição no lugar).

## 184. #421 itens 1–2 — sem central de Recompensas; topo com avatar 40 px na base da marca (2026-12-17)

Decisão do Julio (17/12, #419/#420/#421): não haverá central de recompensas. Recompensas aparecem no momento e no
lugar: animação curta ao conquistar (ex.: "Você é Descobridor de <artista>"), selos no perfil do fã e destaque dos
primeiros ouvintes/apoiadores no perfil do artista; o "painel do fã" é o próprio perfil. Saem o item "Recompensas" do
menu, o selo "Novo", a folha (`components/recompensas.tsx`) e a rota `/api/recompensas` (sem novos registros pela
interface); a tabela `recompensas_interesse` fica, sem apagar dados, e o total segue no `/diagnostico`. Topo: desfeita
a redução do item 7 da #404 — foto de 40 px e ☰ de 28 px; a base (pé do anel de 2 px da foto; traço de baixo do ☰)
alinhada à linha de base do texto "radioOn" (246/270 da altura da logo), alvo ≥ 44 px. Conferido a 360 px nos 3 temas,
logado e deslogado, com linha guia (diferença ≤ 0,3 px). O item 3 (envio em revelação progressiva) vem em PR próprio.

## 185. #421 item 3 — enviar música em revelação progressiva (2026-12-17)

Substitui as 4 etapas com "Continuar" da #386 (decisão 170). `/enviar` é uma página só que cresce para baixo: abre só
com a área do áudio; ao escolher o arquivo a seção encolhe numa linha-resumo ("Áudio · arquivo · 0:03 ✓", tocar reabre
para trocar) e a Capa aparece abaixo, com rolagem suave até ela e foco no título (leitor de tela). Capa concluída
(recorte "Usar esta capa" ou "Usar esta arte, feita do título") revela os Detalhes: nome artístico (1º envio, #398),
título sugerido do nome do arquivo, gênero e clima em chips, ficha técnica recolhida; depois a linha "Tenho os
direitos" com a ajuda atrás de um toque. Publicar, o único botão grande, aparece só com os direitos marcados; faltas
(arquivo, faixas, título, nome) são explicadas no Publicar e reabrem a seção do áudio quando é o caso. No topo, abaixo
da barra, o cartão da faixa se monta ao vivo e fica fixo (capa → título → artista · gênero → onda → duração).
Álbum/EP: a lista de faixas se monta na própria seção (reordenar/renomear/tirar) e continua aberta até a capa; nome do
lançamento e formato ficam nos Detalhes; o cartão mostra "EP · N faixas". Saem a barra de etapas, o rodapé fixo com
Voltar/Continuar e as prévias "Na Rádio"/"Ao compartilhar" (o cartão do topo é a prévia). Animações ≤ 250 ms
(`ds-entrar`), cortadas por "reduzir movimento"; rascunho no aparelho a cada mudança. Navegação inferior segue escondida.

## 186. #428 fatia 1 — checkpoint de design: "Seu perfil" sem abas e "Seus números" (2026-12-17)

Telas antes da implementação: `/prototipo/perfil-v3` (`?ver=visitante|dono|editar|menu`) e `/prototipo/numeros`
(`?aba=`, `?periodo=7|30`), `notFound()` em produção, `noindex`, dados de demonstração (Lia Norte, artista e playlister),
nada grava. Seu perfil: página corrida sem abas (topo, frase, prova social em uma linha, Seguir/Tocar/Compartilhar,
redes → Faixas com "Ouça primeiro" → Playlists → Destaques → Fãs → Artistas/Playlists/Gêneros que curte → Seguindo);
dono vê igual + "Editar perfil" e o link pequeno "Seus números". Modo Editar concentra a gestão: ⋯ por faixa (Editar,
Ouça primeiro, Apagar — na implementação real, Apagar pede confirmação), fixar/tirar destaques, "Como artista" (nome
artístico, moods, story de bio) e o que falta. Seus números: período 7/30 dias ao lado do título (único controle; 30 dias
agrupa colunas por semana), abas dos papéis sem repetir (Ouvinte = o que ouve; Artista = quem te ouve + stories;
Playlister = o que as playlists geram). Menu: foto → Seu perfil; item "Seus números". Implementação só depois do
"aprovado" do Julio na #428.

## 187. #427 — origem de cada escuta e os gráficos que faltaram nos painéis (2026-12-17)

Migration aditiva `20261218000000_escuta_origem`: `listen_events.origem` (texto com check: radio, playlist,
link_compartilhado, story, busca, perfil, outro) e `origem_ref` (uuid da playlist/perfil/story), ambas nulas, com índice
parcial. O player manda a origem da tela em que o play começou (`lib/listen/origem-cliente.ts`; próxima/anterior herdam;
`/?tocar=` ou a 1ª página da aba vinda de fora = link compartilhado); `/api/listen/start` valida (`normalizarOrigem`) e
grava com service_role logo após `listen_start` (função não alterada: o validador não aceita OR REPLACE). É só rótulo de
estatística: validação da escuta e pontos seguem no Postgres. Falha ao gravar (ex.: migration pendente) não derruba a
escuta. **Fração ouvida sem coluna nova:** `seconds_listened` (relógio do servidor) ÷ `tracks.duration_sec`, até 1 —
mais confiável que um valor do cliente. Painéis (`lib/perfil/numeros-queries.ts`, cada leitura falha sozinha):
Ouvinte "De onde vem o que você ouve" (segundos por origem, 7 dias, RLS próprio); Artista "De onde vêm os ouvintes"
(ouvintes distintos pela 1ª origem, 7 dias, service_role); Playlister "Faixas que seguram o ouvinte" (% médio ouvido das
escutas vindas das suas playlists, 30 dias, ≥ 3 escutas); "Seus stories" (visualizações de outros e votos de enquete,
7 dias) na aba Artista, ou na Ouvinte para quem não é artista. 3 maiores origens + "Outros"; bloco sem dado some.

## 188. #431 — topo alinhado pela base do bloco "On" da logo (2026-12-17)

Pedido do Julio (prints de 17/12): a linha de referência do topo passa a ser o ponto MAIS BAIXO da logo, a base do
bloco laranja "On" onde o gramofone se apoia (linha 258 de 270 da imagem, medida nos pixels de `public/brand/logo.png`),
e não a base do texto "radio" (246/270, DECISIONS 184). Tamanhos mantidos (foto 40 px, ☰ 28 px); só a posição muda.
Foto: pé do anel ≈ 1,6 px abaixo da linha (compensação óptica, círculo apoiado em reta parece flutuar). ☰: traço de
baixo na linha (−5 px de margem) e botão sem fundo, nem no hover (o hover "grudava" no toque e virava bolinha cinza);
alvo de toque de 44 px invisível, foco visível mantido. E2E (#404 item 7) confere 360 px e desktop nos 3 temas, logado e
deslogado, com a linha guia no print (prints no branch `prints`, pasta 431).
## 189. #432 — Rádio sem os chips de filtro (2026-12-17)

Decisão do Julio/advisor: os chips "Tudo / Faixas / Playlists" (e "Álbuns", que só aparecia com álbuns e ficaria
sozinho) criavam uma decisão antes do play, repetiam o que já existe e geravam telas vazias com catálogo pequeno. A
Rádio vira uma visão só (`components/radio-cliente.tsx`, `data-testid="visao-tudo"` mantido); o restante da Home
(clima, Seleção radioOn, stories, Continue ouvindo) fica, já que a issue só pediu tirar os chips. A lista completa de
faixas vai para o Explorar em "Todas as faixas" (`components/todas-as-faixas.tsx`, `Segmentado` do DS com "Mais
recentes" e "A–Z", lista corrida sem rolagem interna, âncora `#todas-as-faixas`), e os álbuns em "Álbuns e EPs"
(`#albuns`). Links antigos: `/?f=faixas` → `/explorar#todas-as-faixas`, `?f=albuns` → `/explorar#albuns`,
`?f=playlists`/`stories` → `/explorar` (307 na página, antes do streaming; `destinoFiltroAntigo` em `lib/menu.ts`).
Saem `CatalogoFaixas` (Últimas adicionadas, Tocar tudo/Aleatório, gêneros) e `GradePlaylists` (o hub do Explorar
cobre as playlists, sem repetir a Seleção, que segue na Rádio).

## 190. #433 — carrossel de conexões com "Para conhecer" e sem piscar (2026-12-17)

`/api/conexoes` devolvia vazio para conta sem vínculos e o carrossel sumia. Agora, com menos de 6 conexões
(`MINIMO_CONEXOES`), a linha completa até 10 itens com sugestões em rodízio (`misturarSugestoes`): artistas que a
pessoa ouviu (escutas próprias, RLS) e não segue, artistas em alta e playlisters das playlists mais ouvidas; sem repetir,
sem a própria pessoa. Só perfis reais do banco (`perfisResumidos` sem nomes de demonstração; excluídos fora) e públicos
(`perfisPublicos`, uma consulta a `user_settings`; falha → ninguém é sugerido). Conexões primeiro, sugestões no fim
(somem quando as conexões crescem); título discreto "Para conhecer" só quando não há conexões; "Ver todos" só com
conexões. Sem piscar: a busca sai no `pointerdown` do botão, fica em memória na sessão (módulo), e o esqueleto só
aparece depois de 300 ms. Erros de cada consulta vão ao log do Worker (`[conexoes] …`) e a linha cai para as
sugestões; sem nada a mostrar, a linha não existe. E2E com os perfis de demonstração (só fora de produção; cookie
`radioon_demo_sem_perfis` simula banco sem outros perfis).

## 191. #436 — Player On v2: checkpoint de design (2026-12-18)

A issue pede checkpoint: a fatia 1 entrega só as telas e o Julio aprova antes de trocar a Rádio. O cartão novo é
`components/cartao-no-ar-v2.tsx`, visível só em `/prototipo/radio` (fora de produção; a Rádio real com `cartaoV2`; o
conteúdo do servidor saiu de `app/page.tsx` para `components/radio-conteudo.tsx`, usado pelas duas rotas). Medidas:
24 px entre a base da marca/foto e o cartão (`mt-[18px]` + os 6 px de base do topo, sem mexer no topo), 16 px de lateral,
20 px por dentro, cantos de 24 px; capa de 140 px com o play redondo de 56 px (âmbar, sombra com deslocamento) a 12 px
para fora do canto inferior direito; título de 20 px (até 2 linhas) abaixo da capa e artista de 15 px; sem o botão
"Ouvir agora" e sem a fileira anterior/próxima (ficam no mini player e no player cheio). Altura fixa ao dar play: a linha
do tempo (4 px) e o equalizador ficam sempre no fluxo (vazios/invisíveis parados). Compartilhar vira só ícone
(`BotaoCompartilhar discreto`, área de 44 px). "A seguir": capas de 48 px, 12 px entre linhas, títulos em até 2 linhas,
duração `white/60`. Revisão do `impeccable-finish-reviewer` (2 correções aplicadas) e axe sem violações graves nos 3
temas. Depois do "aprovado": trocar `CartaoNoAr` por `CartaoNoArV2` em `components/radio-cliente.tsx` (renomear e apagar
o antigo), ajustar os E2E que procuram "Ouvir agora"/"Faixa anterior" no cartão e apagar a rota de protótipo.

**192. #428 fatia 2 (aprovada em 18/12).** `/perfil/[id]` vira página corrida (Faixas → Playlists → Destaques → Fãs → O que
curte → Seguindo; seção vazia some), sem `AbasPerfil`. O dono ganha "Seus números" (`/minha-radio`) ao lado de "Editar
perfil", e a gestão (⋯ das faixas, stories e destaques, ajustes do artista, gostos) vai para `GestaoDoDono`
(`components/gestao-do-dono.tsx`), renderizada só no modo Editar (`SoNaEdicao`). `/minha-radio` fica só com estatística
(título "Seus números", abas por papel conquistado); playlists só na Biblioteca; criar story só na aba Criar. Menu: a foto e
"Seu perfil" abrem `/perfil/<id>`; novo item "Seus números". Protótipos apagados. Pendências: seletor 7/30 dias
(exige queries por período), "Tocar" do ouvinte/playlister (hoje só artista), prova social "N escutas geradas", e o
formulário "Perfil de artista" repete campos que já se editam no lugar (unificar).

**193. #428 fatia 3, itens 2–3 (18/12).** O Tocar do perfil (`BotaoTocarArtista`) aparece para todo perfil com fila:
artista = as faixas (Ouça primeiro primeiro); só playlister = a playlist em alta (mais escutas das faixas; empate ou zero:
a primeira da vitrine); só ouvinte = "Mais tocadas" (só com o lado de ouvinte público; desligado, o botão some). Regra pura
`filaDoTocar` em `lib/perfil/publico.ts`. Prova social do playlister: "N escutas geradas" na linha de seguidores, mesma
conta da aba Playlister de Seus números (`escutasDaPlaylist`); zero some. `lerFaixasDasPlaylists` passa a devolver as
faixas na ordem (`position`) e alinhadas aos ids; sem banco (demo), cai no mosaico da playlist. Perfil oficial fica sem Tocar.

**194. #428 fatia 3, itens 4–5 (18/12).** O formulário "Perfil de artista" (modo Editar) deixa de repetir frase, Sobre,
cidade/país e moods (editados no lugar); fica com "Soa como", "Ouça primeiro", foto no perfil e o interruptor do story de
bio. `salvarPerfilArtista` grava só `avatar_url`, `soa_como` e `ouca_primeiro` (antes sobrescrevia bio/sobre/cidade/país/
moods com o que viesse no formulário). Prints 360 px nos 3 temas (visitante, dono, Editar, Seus números, playlister) no
branch `prints`, pasta `428-f2`.

**195. #442 fatia 1, checkpoint de design (18/12).** Editor de playlist v2 em `/prototipo/playlist` (fora de produção,
estado só local; `?estado=vazia|tres|pronta`), componente `components/editor-playlist-v2.tsx`. Página única: capa em
mosaico automático (176 px) com título e descrição no lugar → Faixas (alça arrasta e reordena, ↑/↓ no teclado; deslizar
para a esquerda remove, com Desfazer no rodapé) → busca inline → trilhos "Tema da semana", "Que você curtiu" e "Em alta"
com "+" âmbar de 44 px na capa (✓ quando já está na lista). O "+" faz a capa voar até a linha nova (280 ms,
`cubic-bezier(0.16,1,0.3,1)`, WAAPI; reduzir movimento desliga). Rodapé fixo sem caixa: "Faltam N faixas para
publicar"; no mínimo (5), Publicar em largura total. Prints 360 px nos 3 temas e GIF em `prints/442-f1`. Depois do
"aprovado": rascunho otimista no cliente (sem "Abrindo o editor…"), ligar às actions atuais de playlist, trocar
`EditorPlaylist` pelo v2, apagar a gaveta `GavetaAdicionar`/`PainelInferior` e a rota de protótipo.

**196. #441 fatia 1, checkpoint de design (18/12).** `components/capa-luz.tsx`: capa quadrada parada (16 px, como o Player
On) com filete âmbar de 3 px girando no contorno: camada `conic-gradient` (rastro de 180°, ponta `#fff3df`) que gira atrás
da capa e é recortada pela borda; só `transform` anima (`.luz-borda`, 6 s por volta, em globals.css). Brilho externo:
a mesma luz desfocada (`blur-md`, 70%). Halo fixo com `--ambiente` (cor da capa gerada, já calculada no player-provider)
a 45%. Pausado: luz para e esmaece (35%), brilho externo some, halo fica. Reduzir movimento: luz parada num ângulo fixo.
Sem AudioContext. Ligada só pela rota `/prototipo/player` (fora de produção; marca `data-prototipo="luz"` no `<html>`);
o player real segue com o vinil. Depois do "aprovado": trocar `CapaVinil` por `CapaLuz` em `player-cheio.tsx`, apagar
`capa-vinil.tsx`, `.vinil-giro`, a rota e `prototipo-luz.tsx`; registrar que o visual do player fica congelado até o beta.

**197. #445 identidade sem rótulo (18/12).** "Ouvinte" deixa de ser rótulo de pessoa (o papel `listener` segue no banco):
`SelosPapel` nunca mostra Ouvinte; o menu mostra sob o nome só os papéis conquistados ("Artista · Playlister"), nada
para quem só ouve. Aba Criar: "Criar playlist" com a linha "vire playlister" e "Enviar música" com "seu perfil de
artista começa aqui", cada linha some com o papel conquistado; os papéis chegam ao cliente por `publicarPapeis`/
`usePapeis` (`lib/identidade/papeis-cliente.ts`), publicados pelo `MenuGaveta` (que já recebe a conta). Seus números:
abas "Você ouve", "Sua música", "Suas playlists" (`ROTULO_ABA`). Comentário sem nome: "Alguém". Celebração mantida.

**198. #443 fatia 1, checkpoint de design (18/12).** Editor de stories v3 em `/prototipo/story` (fora de produção, estado
local): `components/editor-story-v3.tsx` + `lib/stories/cena-v3.ts` (tipos, cena inicial, 6 modelos). Um só `Palco` 9:16
medido em `cqw` serve ao canvas e às miniaturas. Abre com a faixa no canvas; tocar no fundo alterna gradiente das cores
da capa → capa desfocada → marinho da marca → foto; tocar na música alterna capa → disco → mini player → cartão com onda.
Topo com fechar e desfazer/refazer sempre visíveis; ferramentas à direita (texto, figurinhas, modelos); rodapé
"Instagram" (exportar PNG 9:16) + Publicar. Texto: barra com 4 estilos (Forte, Limpo, Mono, Fino; só Geist/Geist Mono,
sem fonte nova), conta-gotas da capa, 5 cores, fundo destacado e alinhamento. Figurinhas em 2 linhas (Marca: Ouça na
radioOn, selo On, Novo single, Ao vivo, contagem, enquete, link; Elementos: Phosphor `thin` + palheta em SVG próprio).
Modelos: Lançamento, Tocando agora, Contagem regressiva, Bastidores, Em turnê, Obrigado; marca-d'água fixa a 45%. Guias
magnéticas (centro e margem segura) e lixeira no `?tela=arrastar`. Pinça/rotação, encaixe com vibração, camadas e
exportação entram na implementação, depois do "aprovado", substituindo `components/editor-story/`.

**199. #441 capa com luz no player (18/12).** Aprovado pelo Julio (18/12 18:51 UTC). `CapaLuz` substitui `CapaVinil` em
`player-cheio.tsx`; saíram `capa-vinil.tsx`, `.vinil-giro`/`@keyframes girar`, a rota `/prototipo/player` e
`prototipo-luz.tsx` (PR #452). O visual do player fica congelado até termos dados do beta.

**200. #442 editor de playlist v3 (18/12).** Aprovado com ajustes (18/12 18:51 UTC). `EditorPlaylist` vira página única:
capa em mosaico e título/descrição no lugar → Faixas → busca inline → trilhos (Tema da semana, Que você curtiu, Ouvidas
há pouco, Em alta ou Sugestões) com "+" de 44 px que voa até a lista (280 ms; reduzir movimento do sistema ou do app
desliga). Ajustes do Julio: sem X por linha (só a alça discreta); remover deslizando para a esquerda (Desfazer no
rodapé) ou pelas opções, que abrem ao segurar a linha 500 ms ou clique direito (pelo teclado, o botão ⋯ aparece ao
receber foco); estado vazio sem texto. `/playlist/nova` renderiza o editor com `id = null` (rascunho otimista):
`criarRascunho(chave)` roda em segundo plano, toda gravação espera por ele e a URL vira `/playlist/<id>` por
`history.replaceState` (sem remontar). Falha na criação: aviso discreto com "Tentar de novo". Editando playlist já
publicada, o rodapé mostra Concluir. Saíram `GavetaAdicionar`, `nova-playlist.tsx` ("Abrindo o editor…"),
`editor-playlist-v2.tsx`, a rota `/prototipo/playlist` e `textoContador`. Prints em `prints/442-f2`.

**201. #443 editor de stories v3 ligado (18/12).** Aprovado pelo Julio (18/12 18:51 UTC). `/stories/novo` abre
`components/editor-story-v3/editor.tsx` (palco em `palco.tsx`, mesmo componente das miniaturas) com a faixa de
`?faixa=<id>`, a que toca ou a 1ª da Rádio. Gestos por pointer events no palco: um dedo arrasta com encaixe magnético no
centro (vibra 10 ms) e guia de margem segura; dois dedos escalam e giram; soltar sobre a lixeira (faixa de baixo) apaga;
segurar 500 ms traz para frente (`z`; camadas padrão figurinha 1, música 2, texto 3, enquete/contagem 4). Teclado: Enter
= tocar, setas movem, +/− tamanho, Delete apaga. Fundo "foto" só entra no ciclo com foto escolhida (botão Foto da
galeria). Enquete e contagem seguem interativas de verdade (`stories.interativo`, formulário `PainelInterativo`); o
modelo "Contagem regressiva" já cria uma contagem para daqui a 7 dias. Saída: `exportar.ts` desenha a cena em canvas
1080 × 1920 (sem foreignObject: Safari suja o canvas); Publicar = WebP ≤ 1,5 MB (JPEG se o navegador não gera WebP),
sem enquete/contagem (o visualizador as desenha); Instagram = PNG com tudo, compartilhar nativo com o link da faixa ou
baixar + copiar link. Trecho do story: ¼ da faixa, máx. 45 s (`inicioSugerido`). Saíram `components/editor-story/`
(v2), `components/editor-story-v3.tsx` e a rota `/prototipo/story`. Prints em `prints/443-f2`.

## 202. #455 e #456 (18/12)

- **#455:** o Player On nunca para. `completarEstacao` (player-provider) pede `/api/estacao/continuacao` (mesmo artista → gênero/clima → programação → catálogo, `lib/player/estacao.ts`) quando restam menos de 3 faixas "a seguir" ou a fila acaba; sem novidade a fila passa a girar. Uma fila só, compartilhada por mini player, Player On e player cheio. Controles ⏮ ▶ ⏭ (play 56 px) em linha própria; play sobre a capa removido.
- **#456:** `safeNext` recusa painéis (/minha-radio, /ajustes); convite de visitante volta à origem ou à Rádio; primeiro acesso de artista também vai à Rádio (`destinoInicio`). Ação pendente (seguir) já existia.

## 203. #459 fatia 1 e #460 (18/12)
- Bio única de 150 caracteres (migration aditiva `20261218100000_bio_150`: só troca o check de 140 para 150; a frase atual já era a bio, nenhum dado muda). No modo Editar, sem campo vazio: linha "+ Adicionar bio" ou o próprio texto como alvo; tocar abre editor focado em tela cheia (contador, Pronto). "Sobre" longo (1000) só para artista, pelo mesmo padrão. Ícones de "o que falta" abrem o editor focado direto. Coluna `sobre` de não artistas fica intacta (sem perda).
- #460 (decisão do Julio): **sem galeria de fotos** no perfil; fotos vivem nos stories (fundo com foto, #443) e nos Destaques (álbuns temáticos: Turnê, Estúdio, Bastidores). Capa do perfil opcional separada do avatar fica para a fatia seguinte (migration aditiva + bucket).
- #460 fatia 1 (204): `profiles.capa_key` (migration aditiva `20261222000000_capa_perfil`) guarda a chave `covers/<conta>/<uuid>`; a URL reaproveita `/api/perfil/<id>/foto?v=` (mesmo envio assinado de 10 min e redirecionamento). Recorte 16:9 no aparelho (`RecorteFoto` com `proporcao`, 1280 px, JPEG ≤ 2 MB); `definirCapaPerfil` valida chave da conta + HEAD no bucket. Topo do artista usa a capa se houver; sem capa, foto ampliada como antes. Playlister/ouvinte-criador: banner 16:9 só com capa; botão em linha no modo Editar. Remover capa = `capa_key null`.

**205. #473 player por tipo de capa e chips de clima (23/12).** Pedido do Julio (pacote 8008549873). A luz âmbar da #441 saiu de vez
(`capa-luz.tsx` removido; `CapaPlayer`): sem foto, vinil girando (10 s por volta, parado ao pausar e com reduzir movimento) com a arte
como selo; com foto, capa parada com sombra e halo da cor dominante (`--ambiente`). Substitui a regra da luz da DECISIONS 199. Editor
de playlist: o interruptor do tema virou chips (Tema da semana primeiro, depois `CLIMAS`); o clima escolhido fica só no estado do editor
e alimenta o trilho "Agora combina com…" (sem migration; persistir o clima na playlist fica como evolução).

**206. #475 Navegação v3 para todos (24/12, fatia 3).** Aprovada pelo Julio (24/12 09:02 UTC, com ajustes entregues na fatia 2).
`lib/nav3.ts`: a v3 (Rádio | Explorar | ＋ | Vibes | Você; topo só com a marca) é o padrão; o cookie `radioon_nav3=0` volta à
barra anterior (reversão sem deploy para quem testa; o código antigo fica até migrar os E2E). `/biblioteca` redireciona (307) para
`/explorar#seus-salvos`. `components/seus-salvos.tsx` (1ª linha do Explorar): Continue ouvindo, Curtidas, Suas playlists (inclusive
privadas, sem arquivadas) e Playlists salvas (`playlist_saves` da própria conta, RLS "vê os próprios", só as públicas do catálogo).
Visitante: histórico do aparelho e o link "Entre para salvar o que curtir". Saíram do caminho principal "Seu som da semana", "Seus
gêneros" e "Sugestões" da Biblioteca (já cobertos por Seus números, Gêneros e Para você). E2E: 14 specs da barra anterior rodam com
`radioon_nav3=0` (`e2e/nav-legada.ts`); a v3 é coberta por `nav3-475` (padrão, redirect, Seus salvos, reversão, play do Player On
visível em 360×640 com mini player) e pelo axe de `/vibes` e `/voce`. CLAUDE.md: telas de consumo incluem Vibes e Você; criar fica
no ＋ e no Perfil do dono. Prints em `prints/475-f3`.

**207. #496 Player On volta a ser a âncora (29/12).** Decisão do Julio: nada acima do Player On além da marca. Revoga a parte da 206 que pôs as bolinhas de stories no topo da Rádio; a linha "Stories" (bolinhas de 56 px) fica logo abaixo do Player On e continua em Vibes.

**208. #497 Vibes na escala do mini player e do perfil (29/12).** Correção de escopo do Julio: só a tela Vibes muda; tokens globais
e outras telas ficam como estão (mini player e perfil do artista são a referência). Card: título 18 px semibold (`leading-6`, alvo
≥ 24 px), artista 14 px com Seguir em pílula de 28 px ao lado (`BotaoSeguir compacto`, área de toque de 44 px), ações laterais só
ícone de 24 px com sombra (sem disco), play de pausa 56 px, barra de progresso de 2 px, margens de 16 px. Arte gerada em fundo de
ponta a ponta: `Capa glifoContido` desenha só o fundo (gradiente, textura em `scale(0.25)`) cobrindo o card e o glifo com anéis num
quadrado de 50 % da largura (ícone ≈ 32 %), acima do centro para não colidir com o play (`capaSvgInterno(…, partes)`). Prints
antes/depois em `prints/497-f1`; merge só com o aprovado do Julio (checkpoint).

**209. #498 Gestos do editor de stories como sticker (29/12).** Arrastar, pinça, giro, guias de centro com vibração e lixeira já
existiam (#443). Mudou: (1) limites da pinça em `limitarPinca` (`lib/stories/cena-v3.ts`): 40–200 % do tamanho base — escala 0,4–2
para música, enquete/contagem e figurinhas de marca; lado 6,4–32 cqw para figurinhas de elemento (base 16); textos seguem 2–32 cqw
(o tamanho é a fonte do estilo, não um "base"). (2) Durante o gesto o item anda por `transform` pintado direto no DOM (`pintar`,
com `will-change`), sem estado do React por quadro; guias e lixeira só re-renderizam quando mudam. Ao soltar, a cena recebe
posição, escala e giro (um passo do Desfazer) e um `useLayoutEffect` devolve o item ao transform do React. Visualizador e cartão
compartilhado já respeitavam escala e giro. E2E: pinça e giro com dois toques reais via CDP (iPhone/Android). GIF em `prints/498-f1`.

### 210. #504: Rádio e Explorar como antes da nav v3; Salvos em Você (30/12)
Decisão do Julio. Rádio: sem bolinhas, LinhaStories em cartões depois de SelecaoRadioOn (o Player On âncora da 207 fica). Explorar: sem "Seus salvos", LinhaStories na 1ª linha. Salvos: `/voce/salvos` (item na aba Você entre Seu perfil e Seus números) com o `SeusSalvos`; `/biblioteca` redireciona para lá. Revoga da 206/207 só o que é sobre stories na Rádio e Seus salvos no Explorar. E2E ajustados; `stories-bio-mobile-visual` volta à versão de cartões.

### 211. #506: Vibes v2 — cards por tipo e mistura no servidor (30/12)
Decisão do Julio + advisor. Vibes é o feed da plataforma: `lib/vibes/mistura.ts` (puro, testado) intercala músicas, stories,
artistas e playlists pelos pesos 50/20/15/15 (a cada posição, o tipo mais atrasado na cota), no máx. 2 iguais seguidos; tipo
sem itens sai da conta; só um tipo restante segue repetido (nunca vazio). Prioridade: novidades ("Novidade"), pouco ouvidas
("Pra você"); stories das últimas 24 h, um card por autor (até 5 segmentos; sem bio, playlist automática nem boas-vindas);
artistas menos ouvidos primeiro, seguidos no fim, perfil privado fora (`user_settings`, só servidor); playlists mais recentes
com faixa tocável. `lib/vibes/queries.ts`: 1 consulta de perfis (bio, cidade, foto, capa_key). "Salvar" da música = reação
`save` (Salvos), igual ao player cheio. Story: tocar avança; barra anima 5 s (texto) ou 15 s (trecho); com movimento reduzido,
só o toque avança. Checkpoint: PR #509 em rascunho; prints em `prints/506-f1` (+ GIF).

### 212. #507: Você abre o próprio perfil; gaveta ☰ só nele; folha do ＋ enxuta (30/12)
Decisão do Julio + advisor. Aba Você → `/perfil/<id>` (conta com id uuid); `/voce` redireciona para lá (a lista só sobra para
as contas demo do E2E sem perfil, id fora do formato uuid). Na nav v3 o `MenuGaveta` mostra o ☰ só quando a rota é o próprio
perfil; a gaveta (aberta assim) não repete o topo da conta nem "Seu perfil": carrossel (conexões + "Para conhecer"), Seus
números, Salvos (`/voce/salvos`; `/biblioteca` segue indo para lá), Configurações, Instalar, Privacidade · Termos, Sair.
Folha do ＋: "Criar" com Música, Playlist e Story (sem a linha "vire playlister"/"seu perfil de artista" da #445). Demo `1`
(Lia) passou a usar o id real do demo (…0601) para o E2E abrir o perfil. Prints em `prints/507-f1`.


### 213. LCP: abertura vem no HTML do servidor (01/01/2027)
Qualidade (PLANO, "Desempenho", issue #185). O Lighthouse da `main` dava LCP ~3,3–3,8 s em Rádio, Explorar e faixa com FCP
~1,1 s: a abertura (logo grande, 1ª visita da sessão) só montava após a hidratação e virava o LCP. Agora o `Abertura` nasce
visível no HTML; `SCRIPT_ABERTURA` (lib/abertura.ts, no `<head>`, junto do da aparência) grava a marca da sessão ou marca
`<html data-abertura="vista">`, e o CSS a esconde. A animação termina com `visibility: hidden`; o componente sai do DOM
1,4 s após hidratar (os E2E seguem esperando `toHaveCount(0)`). Logo da abertura com `fetchpriority="high"`. Medição local
(Lighthouse mobile simulado): LCP observado = FCP (antes vinha depois da hidratação); LCP simulado 3,5/3,2/2,9 s (antes
3,8/3,5/3,3 s no CI). O que sobra é o volume de JS inicial (~270 KB em chunks assíncronos) entrando no grafo simulado:
próximo passo de desempenho é reduzir JS do layout (player, login contextual, navegação) com import dinâmico.

### 214. JS inicial do layout: gaveta ☰ e painel de login sob demanda (01/01/2027)
Qualidade (PLANO, "Desempenho", #185; próximo passo da 213). Medição no build (`*_client-reference-manifest`, gzip): o grupo
do `app/layout` tinha 57,4 KB, com a gaveta ☰ inteira (botão do Google/GIS, instalar, conexões, server actions) e o
`ds/interativos` (só pelo `PainelInferior` do login contextual). Agora `components/gaveta-conta.tsx` (gaveta, carrossel de
conexões, `ConexoesDaConta`) carrega por import manual na intenção sobre o ☰ (pointerdown/hover/foco/clique), montada
fechada e aberta no quadro seguinte (a 1ª abertura também desliza); `buscarConexoes` foi para `lib/seguir/conexoes-cliente.ts`.
O login contextual baixa painel + formulário juntos no `pedirLogin` (falha do chunk → `/entrar?next=`). A captura do
`beforeinstallprompt` segue no `RegistrarSW`. Resultado: layout 38,3 KB gzip (−33%), Home 92,9 → 83,3 KB. `MiniPlayer`,
`PlayerProvider` e a barra ficam (aparecem na 1ª pintura). Sem mudança visual.

### 215. Painel de compartilhar sob demanda (01/01/2027)
Qualidade (PLANO, "Desempenho", #185; próximo passo da 214). O `BotaoCompartilhar` (Player On da Home, faixa, álbum, perfil),
`AcoesPlaylist` e `ListaPlaylists` importavam `story-paineis` só pelo `PainelCompartilharAlvo`, levando junto comentários,
menu do story, login contextual, rasterização do cartão e a server action de preferências. Agora `SobreTudo` mora em
`components/sobre-tudo.tsx` (reexportado por `story-paineis`) e `components/compartilhar-sob-demanda.tsx`
(`PainelCompartilharSobDemanda`) baixa o painel por import manual ao abrir (pré-carga no pointerdown/foco do botão), com
cache do módulo; até baixar nada aparece. Resultado (gzip, grupo da rota com layout): Home 83,3 → 71,5 KB, faixa
64,3 → 50,7, Vibes 63,6 → 48,6, playlist 102,6 → 92,8; Explorar igual. Sem mudança visual.

### 216. Fila, passos de instalar e cartão sob demanda (02/01/2027)
Qualidade (PLANO, "Desempenho", #185; próximo passo da 215). Três módulos saíram do JS inicial da Home: o `PainelFila` do
Player On (baixa ao tocar em "Ver fila", pré-carga no pointerdown/foco), os passos ilustrados do painel "Instalar a radioOn"
(`components/instalar-passos.tsx`, baixados ao abrir o painel; vale também para a gaveta ☰ e o Você) e o gerador de SVG do
cartão, que vinha junto só por `cartaoDaFaixa` (dados em `lib/compartilhar/cartao-dados.ts`, reexportados por `cartao.ts`).
O padrão virou `lib/sob-demanda.ts` (`sobDemanda(import)` → `carregar` + `useModulo(ativo)`, cache do módulo, nova
tentativa após falha de rede), o mesmo método da 215 (import manual, sem Suspense). O `player-cheio` segue com a fila
estática (ele já é sob demanda). Resultado (gzip, rota + layout): Home 73,8 → 66,9 KB, Você 57,7 → 56,5; faixa, Vibes,
Explorar e playlist +0,1 a +0,5 só por redistribuição dos mesmos módulos entre arquivos do layout (bruto +33 B). Sem
mudança visual.
