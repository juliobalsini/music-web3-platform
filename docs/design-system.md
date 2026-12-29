# Design system do radioOn

Fonte: `app/globals.css` (tokens `--ds-*`), `components/ds/index.tsx` (sem estado, servidor ou cliente),
`components/ds/interativos.tsx` (com estado), `lib/ds.ts` (funções puras testadas). Demonstração: seção
"Design system" em `docs/prototipo-mobile.html`.

**Regra:** toda tela nova ou alterada usa estes componentes; texto explicativo longo vira `Ajuda` (abre ao tocar).

## Tokens
- **Cor** (Original/preto neutro é o padrão (Grafite #1f2024 e Azul On #00112a, marinho da marca, são os outros dois); `data-tema="grafite|azul"` no `<html>` troca a paleta inteira, #232):
  `--ds-bg`, `--ds-bg-2`, `--ds-surface`, `--ds-surface-2`, `--ds-texto`, `--ds-texto-2`, `--ds-borda`, `--ds-destaque`,
  `--ds-destaque-2`, `--ds-sobre-destaque`, `--ds-ok`, `--ds-erro`, `--ds-aviso`. O âmbar (`--ds-destaque`) é fixo em todos os
  temas. `[data-tema-previa="…"]` aplica a paleta de um tema só num trecho (cartões de prévia em Configurações).
- **Ícones** (#387): Phosphor Icons (`@phosphor-icons/react`, MIT). Peso `regular` no geral, `fill` no estado ativo (aba atual,
  curtido, salvo, botões de tocar), `bold` no check de seleção, `duotone` só em ilustração. Componente cliente importa de
  `@phosphor-icons/react`; server component, de `@phosphor-icons/react/ssr`. Equivalência com os nomes antigos: `lib/icones/mapa-phosphor.ts`.
- **Utilitários de tema** (Tailwind, seguem os tokens): `tinta` (texto/ícone base: `text-tinta/70`, `bg-tinta/10`), `fundo`
  (`--ds-bg`), `fundo-2` (`--ds-bg-2`), `sobre-destaque` (texto e ícone em botão de destaque). Não usar `text-white`,
  `bg-night-*` nem `text-night-900` em tela nova. Exceção: telas sobre capa ou foto (player cheio, stories, "No ar",
  abertura) levam `.tema-escuro` na raiz e ficam escuras em qualquer tema; ali cor fixa é permitida.
- **Tipografia:** Geist (já carregada); título de tela `text-2xl font-semibold`, seção `text-lg font-bold`, corpo 16 px, apoio `text-sm`
  em `--ds-texto-2`; números com `tabular-nums`.
- **Espaçamento:** `--ds-esp-1…6` (4, 8, 12, 16, 24 px); raio `--ds-raio` (12 px); alvo de toque ≥ 44 px (`min-h-11`).
- **Movimento:** `--ds-mov-rapido` 150 ms, `--ds-mov` 250 ms, `--ds-ease` (ease-out exponencial). `prefers-reduced-motion` zera
  animações e transições globalmente (regra em `globals.css`).

## Componentes
| Componente | Uso |
|---|---|
| `CartaoCapa` | faixa, álbum, playlist: capa + título + apoio + ação (`horizontal` para listas) |
| `ChipStatus` | Publicada / Em processamento / Falhou; texto sempre presente, cor só reforça |
| `Abas` | abas segmentadas (radiogroup, setas ← →) |
| `AnelProgresso` | progresso 0–1 em SVG (`role=progressbar`) |
| `GraficoCircular` | rosca em SVG com legenda textual |
| `BarrasLeves` | barras horizontais em divs, valor em texto |
| `LinhaEstatistica` | rótulo + número em destaque |
| `EstadoVazio` | ilustração, frase curta e uma chamada para ação |
| `Esqueleto` | carregamento (contêiner com `aria-busy`) |
| `PainelInferior` | bottom sheet em `<dialog>` modal (Esc, toque fora, ×) |
| `LinkConta` / `BotaoEntrar` / `useLoginContextual` | ação que exige conta: visitante vê o painel de login (`components/login-contextual.tsx`) e volta ao ponto de origem |
| `Interruptor` | liga/desliga em linha de lista (`role=switch`), título + apoio curto; agrupar em cartão com `divide-y` (Configurações) |
| `MenuMais` | menu ⋯ (Esc, toque fora, `role=menu`) |
| `Ajuda` | `<details>` que guarda o texto longo |
| `Trilho` | lista horizontal sem barra, encaixe e setas no desktop; `visiveis={n}` mede os cards para o próximo aparecer ~20% na borda |
| `Prateleira` | seção com título/apoio + `Trilho`; com mais de 8 itens, "Ver tudo" abre a grade completa no lugar |

Acessibilidade: contraste AA, foco visível global, nenhum estado só por cor, sem bibliotecas de gráfico (SVG/divs).

## Abertura (splash) no Android
- Ícones `any` e `maskable` são arquivos separados (`public/icons/`), gerados por `node scripts/brand/gerar-icones.mjs`, que **falha** se o
  conteúdo sair do círculo central de 80% (raio 40%). Medido: `any` 35,0% e `maskable` 32,7% do lado.
- `background_color` e `theme_color` = `#00112a` (mesmo marinho do app); a abertura interna (`components/abertura.tsx`) usa o mesmo fundo e o
  logo centrado a 64% de 12 rem (a mesma proporção do ícone `any`), para a transição splash → app ser contínua.
- Teste: emulação Android (DevTools → Android, Application → Manifest mostra os dois ícones) e `pnpm e2e` cobre a abertura.
  Não há dispositivo real no agente; **conferir no celular** após o deploy (reinstalar o PWA para o Android reler o manifest).

## Telas de consumo sem convites para criar

Rádio/Home, Explorar, player, visualizador de stories e páginas públicas de faixa, álbum, playlist e perfil servem para ouvir,
descobrir e compartilhar: nenhuma chamada para criar ou editar. Criação fica em Criar (+) da barra inferior, Meus envios, Perfil do
dono (abas Artista e Playlister), ícone + da Biblioteca e "Enviar música" da gaveta. O Tema da semana é seção comum (playlists
marcadas), sem banner de convite.

## Vibes: escala de referência (#497)

Vibes segue a escala do mini player e do perfil do artista (sem tokens próprios): título 18 px semibold, artista 14 px com
`BotaoSeguir compacto` (pílula de 28 px, toque de 44 px) ao lado, ações laterais só ícone de 24 px com sombra, barra de progresso
de 2 px e margens de 16 px. Arte gerada de ponta a ponta usa `Capa cobrir glifoContido`: o fundo cobre o card e o ícone fica
contido (≈ 32 % da largura).
