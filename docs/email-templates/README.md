# Modelos de e-mail com código (issue #120)

Login por **código de 6 dígitos** em vez de link. Cada modelo tem a versão HTML (para colar no Supabase) e a versão
texto puro (`.txt`, referência e cópia para clientes sem HTML). Variáveis: `{{ .Token }}` (o código), `{{ .SiteURL }}` e
`{{ .Email }}` (botão "Entrar agora", #254).

**Botão "Entrar agora" (#254):** abaixo do código, leva a `{{ .SiteURL }}/entrar?codigo={{ .Token }}&email={{ .Email }}`
(no "Change Email Address", mais `&tipo=email_change`). O app confere o código sozinho, tira código e e-mail da URL e
volta para onde a pessoa estava (ou a Home); código vencido abre a tela do código com o e-mail e "Reenviar".
O Supabase monta os e-mails com o `html/template` do Go, que já codifica os valores dentro do `href` (por isso não há
`urlquery`, que esse motor proíbe). O **Site URL** do Supabase (Authentication → URL Configuration) precisa ser
`https://radioon-ten.vercel.app`.
Identidade: fundo marinho `#00112A`, código em âmbar `#E89A3C`, logo por URL pública
(`https://radioon-ten.vercel.app/brand/logo.png`, com `alt="radioOn"` se a imagem for bloqueada).
Renderização conferida no E2E (`e2e/login-codigo-mobile-visual.spec.ts`): 360 px de largura, esquema claro e escuro,
sem rolagem lateral. O fundo já é escuro, então o modo escuro do Gmail não inverte o contraste.

## Onde colar (Supabase → Authentication → Emails → Templates)

| Aba do Supabase | Arquivo | Assunto |
| --- | --- | --- |
| Magic Link | `magic-link.html` | `{{ .Token }} é seu código de verificação da radioOn` |
| Confirm signup | `confirm-signup.html` | `{{ .Token }} é seu código de verificação da radioOn` |
| Change Email Address | `change-email.html` | `{{ .Token }} é seu código de verificação da radioOn` |

"Change Email Address" é usado quando uma sessão anônima (quem ouviu sem conta) vira conta: o app troca o e-mail da
sessão anônima e confirma com o código, mantendo pontos e histórico.

## Ajustes no painel (Authentication → Providers → Email)

- **Email OTP Expiration:** `600` segundos (o e-mail diz "Ele expira em 10 minutos").
- **Email OTP Length:** `6`.
- Manter "Confirm email" ligado.

## SMTP (Authentication → Emails → SMTP Settings)

Conta Gmail dedicada com verificação em 2 etapas e **senha de app** (não a senha da conta).

| Campo | Valor |
| --- | --- |
| Enable Custom SMTP | ligado |
| Sender email | o endereço do Gmail dedicado |
| Sender name | `radioOn` |
| Host | `smtp.gmail.com` |
| Port number | `465` |
| Username | o endereço do Gmail dedicado (completo) |
| Password | a senha de app de 16 letras (sem espaços) |
| Minimum interval between emails | `60` segundos (igual ao "Reenviar em 60 s" da tela) |

**Rate limit** (Authentication → Rate Limits → "Rate limit for sending emails"): `20` por hora. Uma conta Gmail comum
envia cerca de 500 e-mails por dia; 20/h fica abaixo disso (480/dia) e evita o bloqueio da conta, que derrubaria todos
os logins. Subir só se o volume real pedir e com outro provedor gratuito.

## Ligar o código no app

Ligado em 2026-11-25 (DECISIONS 133): `LOGIN_CODIGO_POR_PADRAO = true` em
`lib/auth/codigo.ts`. Para voltar ao link sem mudar código: `NEXT_PUBLIC_LOGIN_CODIGO=0` na Vercel.
