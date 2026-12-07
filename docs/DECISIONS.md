# Decisões — índice

Uma linha por decisão (número e título). O texto completo está em `docs/historico/decisoes.md`:
ler só a decisão do tema da tarefa (`grep -n '^<n>\.' docs/historico/decisoes.md`).
Nova decisão: texto completo no fim do histórico e uma linha aqui. Limite deste arquivo: 10 KB.

1. Protótipo arquivado em legacy-vite
2. Next.js 16 (App Router) com Turbopack, pnpm via corepack, No…
3. Chaves Supabase novas e legadas
4. Três clientes Supabase
5. Escrita restrita ao servidor por desenho de RLS + GRANTs
6. points_ledger append-only em três camadas
7. Faixa só pode ser published com rights_confirmed = true
8. Testes com node --test
9. vercel.json com regions: ["pdx1"]
10. Limite diário de pontos “configurável”
11. Migration aplicada sem supabase link
12. Projeto Vercel radioon
13. Agente agendado no GitHub Actions
14. PAT do agente = fine-grained do Julio
15. Aprovação das travas por ambiente com revisor
16. Ruleset na main
17. Scripts de trava rodam da main
18. Allowlist de SQL
19. SUPABASE_DB_URL como secret de ambiente
20. .claude/settings.json versionado
21. Skill impeccable vendorizada
22. Backblaze B2 no lugar do R2
23. Limites diários da conta gratuita
24. Player econômico em requisições
25. CORS do bucket
26. Ranking de playlists
27. Heartbeats
28. Home "play primeiro"
29. Métricas básicas
30. Numeração da fase
31. Destino pós-login em cookie
32. Autoplanejamento
33. Identidade do cartão da marca
34. Referências do pedido
35. Player único no layout
36. Migration aditiva 20261110000000
37. Capa no B2
38. Rádio
39. Apoiar artista = gesto gratuito
40. Minha rádio substitui /metricas e /pontos
41. Bug "nada toca" (execução 2026-11-10, prioridade máxima)
42. Catálogo de demonstração
43. Envio no celular
44. Login
45. PWA
46. Curadoria de playlists (item m)
47. Ranking de playlists por escutas (item n; substitui a decisã…
48. Visitante ouve sem entrar, com sessão anônima do Supabase
49. Teto de pontos do anônimo
50. Vínculo ao entrar
51. /privacidade e /termos
52. Auditoria para anônimos (item s)
53. Reação "apoiar" exige conta
54. Testes de RLS rodam num Postgres real
55. Rádio no cliente
56. Capa gerada em SVG
57. Rádio radioOn
58. Open Graph
59. Gênero/clima
60. Playlist para qualquer conta
61. Álbum/EP
62. Stories
63. Perfil oficial radioOn é virtual
64. Seleção radioOn é calculada, não gravada
65. Clima do horário (Brasília)
66. "N ouvindo" inclui o próprio ouvinte
67. (revisada em 2026-11-12, 2ª instrução do Julio)
68. Continue ouvindo no aparelho (localStorage)
69. Vestígio de Cloudflare/R2
70. AAC 192 kbps só para origens sem perda ou lossy ≥ 256 kbps
71. Loudness aplicada no player, nunca no arquivo
72. Migration aditiva sem UPDATE
73. Proxy workers.dev com cache em KV
74. NEXT_PUBLIC_AUDIO_BASE_URL
75. Workflows
76. Licença proprietária (2026-11-12, aprovada pelo Julio)
77. Vitrine
78. Causa real do bloqueio em .github/
79. Autonomia de planejamento e segurança
80. Auditoria de segurança
81. Teste visual mobile
82. URL do Worker como padrão no código (2026-11-12)
83. Rollback do proxy por padrão (2026-11-12)
84. Proxy restrito e transcodificar sem secret novo
85. Verificação de segurança dos workflows no gate
86. worker-deploy deriva o endpoint do B2
87. Stories v2 (issue #113, 2026-11-13)
88. Interação nos stories (fase 2)
89. Navegação e conta v2 — fatia 1 (issue #116)
90. Ícones de compartilhar (issue #116, item 9)
91. Playlists v2, fatia 1 (issue #122)
92. Base visual e envios (issue #124)
93. Proxy de áudio religado (issue #101, 2026-11-14)
94. Modelo operacional v2 (issue #103, 2026-11-14)
95. Seguir perfis (issue #116, item 4 e parte do 11, 2026-11-14)
96. Logo rápida (issue #116, item 2, 2026-11-14)
97. Login contextual (issue #116, item 5, 2026-11-14)
98. Meus envios: editar, apagar lógico e desfazer por 30 dias
99. Configurações, fatia 1
100. Uso do agente distribuído ao longo do dia
101. Stories reposicionados e story de bio automático
102. Login v2, fatia 1 — código de 6 dígitos
103. Login v2, fatia 2 — Google oficial, One Tap, painel único e…
104. Playlists v2, fase 1, fatia 2 — editor
105. Playlists v2, fase 1, fatia 3 — capa própria com recorte
106. Curadoria por faixa no editor da playlist
107. Artista ativado no 1º envio
108. "Sua faixa está em N playlists"
109. Mini editor de capa (#122, fase 2, item 4; 2026-11-16)
110. Hub de playlists (#122, fase 2, item 1; 2026-11-16)
111. Curadores oficiais (#122, fase 2, item 2; 2026-11-16)
112. Tema da semana (#122, fase 2, item 3; 2026-11-16)
113. Skills de qualidade e acessibilidade automática
114. Lighthouse CI como aviso, no app compilado do CI
115. Eficiência do agente: índice de decisões, contexto ≤ 8 KB, gate rápido p/ .md
116. Configurações > Aparência: destaque, texto maior, reduzir animações (sem tema claro)
117. Tema claro/automático: utilitários `tinta`/`fundo`/`sobre-destaque`, telas imersivas `.tema-escuro`, logo claro
118. Equalizador: 4 predefinições fechadas (3 bandas Biquad), só com áudio do proxy (CORS)
119. Exportar meus dados: GET JSON com a sessão (RLS) filtrado pela coluna dona, sem service_role
120. Seus gostos: até 5 gêneros da lista fixa em `prefs.gostos`; Seleção radioOn reordenada no cliente
121. Foto própria do perfil: `covers/<conta>/<uuid>`, chave em `user_metadata.foto_propria`, rota pública `/api/perfil/<id>/foto?v=`
122. Primeiro acesso: `/onboarding/gostos` pulável depois do perfil, até 3 gêneros; quem já tem gostos segue direto
123. Meus envios v2: abas na URL (`?aba=`), números por service_role só-leitura, duplicatas por título normalizado e duração ±1 s
124. Aba Artista no perfil: só para artista com faixa publicada, métricas privadas pelo service_role só-leitura, 7 dias em UTC
125. Perfil "Você" e perfil público: estatísticas só das escutas do dono (RLS), dia em UTC; público só com foto, selos e seguidores
126. Trilha do artista: 5 passos na aba Artista, derivados do banco a cada leitura; "compartilhar" só no aparelho (localStorage)
127. E2E logado do editor de playlist: rascunho de demonstração …0701 por cookie de teste, só fora de produção, ações sem banco
128. Botão "Instalar a radioOn": evento nativo capturado no cliente; iPhone e Android sem evento → 3 passos; app interno → abrir no navegador
129. Revisão pré-beta (fatia 1): logo da interface em WebP sem perda (PNG só nos cartões OG); 3 primeiros cards de story sem lazy
130. Revisão pré-beta (fatia 2): visualizador de stories, login e cliente Supabase por import dinâmico (Home 300 → 224 KB gzip); bf-cache aceito
131. Revisão pré-beta (fatia 3): TBT alto da Home era artefato do Supabase fictício (medir contra a `main` lado a lado); Explorar em paralelo; favicon 63 → 20 KB
132. TypeScript 6 e `@types/node` 26 aceitos (Sprint 2026-48): sem mudança de código nem do tsconfig; runtime segue Node 24
133. Login por código ligado (#120): `LOGIN_CODIGO_POR_PADRAO = true` após o SMTP do Julio; reverter sem deploy com `NEXT_PUBLIC_LOGIN_CODIGO=0`
134. Perfil com identidades (#231): abas Ouvinte/Artista/Playlister com convite em vez de aba vazia; gostos e perfil de artista saem de Configurações; escutas da playlist = soma das escutas das faixas; demo logado por cookie no E2E
135. Temas Original/Grafite/Azul On (#232): só temas escuros, âmbar fixo; claro, automático e cor de destaque removidos (voltam ao Original); EQ ao vivo de 10 bandas no player com Comparar, Noite com compressão e 3 personalizados nas preferências
136. Story de bio com interações (#248): uma linha em `stories` por artista (`bio = true`, índice único), criada pelo servidor; reaproveita curtidas, comentários, visualizações e denúncias com as RLS existentes; posts filtram `bio is null`
137. Editor visual de story (#249, fatia 1): o editor desenha o palco num WebP 1080 × 1920 e publica pela API de sempre (sem migration); o visualizador reconhece esse tamanho e mostra em tela cheia, com o texto como `alt`; foto e música seguem no formulário simples (`?simples=1`) até as fatias 2–3
138. Editor de story, fatia 2 (#249): foto da galeria lida só no aparelho, mesmos gestos do texto (+ teclado); 5 filtros como matriz de cor única para a prévia (SVG `feColorMatrix`) e os pixels do canvas; sobe só o WebP do palco (sem API nem migration)
139. Voltar faixa (#258): regra única `acaoAnterior` (>3 s reinicia; senão a anterior da fila; no início reinicia) nos três players e na Media Session; mini player sem botão novo, só gesto (direita = anterior, esquerda = próxima); foto do editor em `<canvas>` em vez de `<img src=blob:>` (alertas do CodeQL no #260)
140. Editor de story, fatia 3 (#249): figurinha de música desenhada em canvas pela mesma função na tela e na imagem; capa pelo proxy com CORS (sem CORS, arte gerada); fundo "Cor da capa"; publica `trackId`/`clipStart` na API atual; botão do formulário simples saiu do editor
141. Editor de story, fatia 4 (#249): figurinhas da marca = os 4 selos dos comentários (`FIGURINHAS`), desenhadas em canvas (contorno/cheia por toque); ao publicar abre o `PainelCompartilharAlvo` existente (cartão 9:16 de `/api/stories/[id]/cartao`); formulário simples (`?simples=1`, `story-form.tsx`) removido
142. Login Google no Android (#264): botão GIS sem FedCM (`use_fedcm_for_button` removido) → modo popup "Escolher uma conta" do Google; One Tap segue FedCM. Chrome conectado: popup lista a conta; sem conta no Chrome: popup (sem tela "adicionar conta"); várias contas: seletor do Google; navegador interno: "Copiar link". "Colar código" removido (autopreenchimento + "Entrar agora").
143. Cloudflare (#287): `cacheComponents` desligado (OpenNext travava toda página); catálogo da Home com `unstable_cache` (60 s, tag `catalogo`)
144. Playlist 404/erro (#326): causa = PGRST201 (embed `profiles` ambíguo por `playlist_saves`); todo embed de profiles leva dica (`profiles!curator_id(...)`), garantido por teste.
145. Next 16.5.0 derruba o Worker (OpenNext; #316 → revert #330): `tests/versao-next.test.ts` bloqueia a versão; bump do Next só com deploy validado.
