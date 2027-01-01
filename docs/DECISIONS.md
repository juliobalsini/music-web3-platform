# Decisões — índice

Uma linha por decisão (≤ 10 KB); texto completo no fim de `docs/historico/decisoes.md`
(`grep -n '^\*\*<n>\.' docs/historico/decisoes.md`; ler só o tema da tarefa).

1. Protótipo arquivado em legacy-vite
2. Next.js 16 + Turbopack, pnpm via corepack
3. Chaves Supabase novas e legadas
4. Três clientes Supabase
5. Escrita só no servidor (RLS + GRANTs)
6. points_ledger append-only em três camadas
7. published exige rights_confirmed
8. Testes com node --test
9. vercel.json com regions: ["pdx1"]
10. Limite diário de pontos “configurável”
11. Migration aplicada sem supabase link
12. Projeto Vercel radioon
13. Agente agendado no Actions
14. PAT do agente = fine-grained do Julio
15. Travas: ambiente com revisor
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
47. Ranking de playlists por escutas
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
115. Eficiência: índice, contexto ≤ 8 KB
116. Aparência: destaque, texto maior, reduzir animações
117. Tema claro/automático: utilitários `tinta`/`fundo`/`sobre-de…
118. Equalizador: 4 predefinições (3 bandas), só com o proxy
119. Exportar meus dados: GET JSON com a sessão (RLS) filtrado pe…
120. Seus gostos: até 5 gêneros da lista fixa em `prefs.gostos`;…
121. Foto própria do perfil: `covers/<conta>/<uuid>`, chave em `u…
122. Primeiro acesso: `/onboarding/gostos` pulável depois do perf…
123. Meus envios v2: abas na URL (`?aba=`), números por service_r…
124. Aba Artista no perfil: só para artista com faixa publicada,…
125. Perfil "Você" e perfil público: estatísticas só das escutas…
126. Trilha do artista: 5 passos na aba Artista, derivados do ban…
127. E2E logado do editor de playlist: rascunho de demonstração ……
128. Botão "Instalar a radioOn": evento nativo capturado no clien…
129. Revisão pré-beta (fatia 1): logo da interface em WebP sem pe…
130. Revisão pré-beta (fatia 2): visualizador de stories, login e…
131. Revisão pré-beta (f3): TBT alto da Home era artefato do Supa…
132. TypeScript 6 e `@types/node` 26 aceitos (Sprint 2026-48): se…
133. Login por código ligado (#120): `LOGIN_CODIGO_POR_PADRAO = t…
134. Perfil com identidades (#231): abas Ouvinte/Artista/Playlist…
135. Temas Original/Grafite/Azul On (#232)
136. Story de bio (#248): uma linha em `stories` por artista (`bi…
137. Editor visual de story (#249, f1): palco em WebP 1080 × 1920…
138. Story f2 (#249): foto lida só no aparelho; 5 filtros como ma…
139. Voltar faixa (#258): `acaoAnterior` única (>3 s reinicia) no…
140. Story f3 (#249): figurinha de música em canvas; capa pelo pr…
141. Story f4 (#249): figurinhas = 4 selos (`FIGURINHAS`); ao pub…
142. Login Google no Android (#264): substituída pela 146.
143. Cloudflare (#287): `cacheComponents` desligado (OpenNext tra…
144. Playlist 404 (#326): PGRST201 (embed `profiles` ambíguo); to…
145. Next 16.5.0 derruba o Worker; 16.5.1 ok
146. Google no toque (#332): botão nosso
147. Identidade do artista (#323): moods e Soa como
148. Editor de playlist v2 (#337): uma coluna; gaveta com abas e…
149. Vitrine (#338, f1): "Quem faz a radioOn"
150. Cartão player por conteúdo (#341, f2): JPEG desenhado…
151. Biblioteca v2 (#321): gêneros com % das escutas válid…
152. Perfil do artista (#274, f3): "ouvintes do mês" = pes…
153. Desempenho (#354, f1): Smart Placement, preconnect ao…
154. Cache do catálogo (#354, f3): `unstable_cache` não pe…
155. Placement (#354, f4): região fixa `aws:us-west-2` no…
156. Google sem gaveta (#365): OIDC `form_post` em `/auth/…
157. JS crítico (Sprint 49): sem `Buffer` no cliente; play…
158. Rodízio (#271, 5–6): bios por visita (novo ≤14 d ×3,…
159. Ciclo de vida (#271, 1–3, fatia 1): migration `202612…
160. Ciclo de vida (#271, fatia 2): Destaques por server a…
161. Cartão player álbum/perfil (#341, f3): migration `202…
162. RUM (#354, f5): beacon 50% → `/api/rum` (≤1 KB, 10/mi…
163. Tempo por consulta (#354, f6): `fetchMedido` loga `[t…
164. Ranking de playlists (Sprint 51, item 4; revisa a 26)…
165. Remover destaque (Sprint 51, item 5): migration `2026…
166. Tela apagada e atalhos (#385): grafo Web Audio só com…
167. Cartão no Actions (#385, 2b): `og_auto` em audio/stre…
168. Checkpoint #386 (ver 170).
169. Checkpoint #387 (protótipo retirado; ver 171).
170. #386: envio em 4 etapas (rascunho local, onda Web Aud…
171. #387 f1: editor v2 (texto no palco, Desfazer), figuri…
172. #387 f2: lucide → Phosphor (fill no ativo, `/ssr` no…
173. #387 f3: enquete/contagem em `stories.interativo` (js…
174. #398 f1–2: papéis derivados no servidor
175. #398 f3: aviso de conquista por aparelho
176. #404 f1: `?de=radio` → `/?tocar=`, uma camada de áudi…
177. #404 f2: Recompensas no menu, `recompensas_interesse`…
178. #413: Recompensas = vitrine…
179. #405 f1: protótipo do Perfil v2…
180. #406 f1: protótipo dos painéis v2…
181. #405 f2: perfil público v2 com dados reais…
182. #405 f3: editar no lugar (campo a campo), links jsonb…
183. #406 f2: abas do dono só estatística (painel.ts), ges…
184. #421 1–2: sem central de Recompensas (menu/folha/rota…
185. #421 3: envio em revelação progressiva (página única,…
186. #428 f1: protótipo Seu perfil sem abas + Seus números…
187. #427: listen_events.origem/origem_ref (servidor, só e…
188. #431: topo na base do bloco "On" (258/270); foto +1,5…
189. #432: Rádio sem chips; Todas as faixas e Álbuns no Ex…
190. #433: menu "Para conhecer"
191. #436: Player On v2 (#439)
192. #428 f2: perfil sem abas
193. #428 f3: Tocar e prova social
194. #428 f3: form do artista enxuto
195. #442 f1: checkpoint editor v2
196. #441 f1: checkpoint capa com luz
197. #445: sem rótulo "Ouvinte"
198. #443 f1: checkpoint editor de stories v3
199. #441: capa com luz no player (vinil fora)
200. #442: editor de playlist v3 em produção
201. #443: editor de stories v3 em produção
202. #455/#456: estação contínua; pós-login na Rádio
203. #459/#460: bio única de 150; sem galeria
204. #460: capa do perfil 16:9 (profiles.capa_key)
205. #473: vinil só sem foto; chips de clima
206. #475: Navegação v3 para todos; Biblioteca → Salvos
207. #496: Player On âncora da Rádio (ver 210)
208. #497: Vibes na escala do mini player
209. #498: pinça 40–200 % no editor de stories
210. #504: Rádio/Explorar como antes da nav v3
211. #506: Vibes v2, cards por tipo
212. #507: Você = próprio perfil + ☰
213. LCP: abertura no HTML do servidor
214. Layout: gaveta ☰ e login sob demanda
215. Compartilhar sob demanda
