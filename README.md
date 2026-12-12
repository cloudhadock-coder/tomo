# Tomo

Diário de leitura em português: estante (quero ler, lendo, lido), cronômetro e registro de sessões, meta anual, estatísticas, recomendações e links de busca em lojas. Login por código de uso único enviado por e-mail (sem senha). Exportação e exclusão de dados conforme a LGPD.

## Stack

- **Web:** React + Vite + Tailwind, servido por nginx (`apps/web`).
- **API:** Fastify + Prisma + PostgreSQL 16 (`apps/api`).
- **Compartilhado:** schemas Zod e tipos usados por web e api (`packages/shared`).
- **Testes:** Vitest (api, web) e Playwright (E2E em `e2e`).
- **Dev:** Docker Compose, Mailpit para capturar e-mails.

## Como rodar

### Docker (stack completa)

```sh
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

Edite o `.env` e preencha ao menos:

- `POSTGRES_PASSWORD` e `OTP_PEPPER` (gere cada um com `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`);
- `SMTP_URL=smtp://mailpit:1025` para ler os códigos de login no Mailpit.

```sh
docker compose --profile dev up -d --build
```

- App: http://localhost:8080
- Política de privacidade: http://localhost:8080/api/privacy/policy
- E-mails de teste (código de login): http://localhost:8025

Sem o profile `dev` o Mailpit não sobe; nesse caso defina um `SMTP_URL` real. A API roda com `NODE_ENV=production` no compose e recusa subir sem `OTP_PEPPER`. Parar: `docker compose --profile dev down` (acrescente `-v` para apagar o banco).

### Dev local (api e web no host)

Requer Node 22+ e Docker (só para o banco).

```sh
npm install
cp .env.example .env          # preencha POSTGRES_PASSWORD, OTP_PEPPER e a senha em DATABASE_URL
npm run db:migrate            # aplica as migrações (o banco precisa estar de pé)
npm run db:seed               # promoções de exemplo (no compose: docker compose exec api node ../../node_modules/prisma/build/index.js db execute --file prisma/seed.sql --schema prisma/schema.prisma)
npm run dev                   # sobe o banco, a api (:3000) e o Vite (:5173)
```

No dev local a API roda fora do Docker: use `SMTP_URL=smtp://localhost:1025` (com `docker compose --profile dev up -d mailpit`) ou deixe `SMTP_URL` vazio e o código de login aparece no console da API. `npm run dev` usa `concurrently`, então funciona no Windows.

## Variáveis de ambiente

Fonte da verdade: `.env.example`. O compose lê o `.env` da raiz; a API em dev local também.

| Variável | Padrão | Descrição |
|---|---|---|
| `POSTGRES_PASSWORD` | (obrigatória) | Senha do Postgres do compose. Vazia, o compose recusa subir. |
| `DATABASE_URL` | `postgresql://tomo:SENHA@localhost:5432/tomo` | Só no dev local. No compose a API monta a URL sozinha. |
| `NODE_ENV` | `development` | No compose a API sempre roda como `production`. |
| `PORT` | `3000` | Porta da API. |
| `ALLOWED_ORIGIN` | `http://localhost:5173,http://localhost:8080` | Origens aceitas (CSRF por `Origin`), separadas por vírgula. |
| `TRUST_PROXY_HOPS` | `0` | Proxies confiáveis à frente da API. O compose fixa `1` (nginx do web). |
| `AUTH_RATE_MAX` | `10` | Requisições por minuto por IP em `/auth/request-code` e `/auth/verify`. |
| `OTP_PEPPER` | (obrigatória em produção) | Segredo do hash dos códigos de login, mínimo 16 caracteres. |
| `SMTP_URL` | vazio | Vazio em dev: código impresso no console da API. Obrigatório em produção. |
| `MAIL_FROM` | `Tomo <nao-responda@tomo.local>` | Remetente dos e-mails. |
| `GOOGLE_BOOKS_API_KEY` | vazio | Opcional, mas veja os avisos abaixo. |
| `AMAZON_AFFILIATE_TAG` | vazio | Parâmetro `tag` nos links da Amazon. |
| `SHOPEE_AFFILIATE_ID` | vazio | Parâmetro `af_id` nos links da Shopee. |
| `MERCADOLIVRE_AFFILIATE_ID` | vazio | Parâmetro `matt_word` nos links do Mercado Livre. |

## Scripts npm (raiz)

| Script | O que faz |
|---|---|
| `npm run dev` | Banco no Docker, api e Vite em paralelo. |
| `npm run build` | Compila shared, api e web, nessa ordem. |
| `npm test` | Vitest da api e do web (o shared não tem testes próprios). |
| `npm run e2e` | Playwright contra um stack já de pé (veja abaixo). |
| `npm run db:migrate` | `prisma migrate dev` na api. |
| `npm run db:seed` | Carrega `apps/api/prisma/seed.sql` (idempotente). |

## Estrutura

```
apps/api         API Fastify, schema Prisma e migrações, policy/<versão>.md
apps/web         SPA React, nginx.conf, snippets/seguranca.conf (CSP e cabeçalhos)
packages/shared  Schemas Zod, tipos e constantes (ex.: POLITICA_VERSAO_ATUAL)
e2e              Testes Playwright e leitura de OTP no Mailpit
brand            Logo, ícones e tokens de design
docs             openapi.yaml e revisões
```

## Testes

- `npm test`: 50 testes na api e 27 no web.
- E2E (cadastro, login por OTP, livro, cronômetro, exportação e exclusão), com o stack do compose de pé:

  ```sh
  npx playwright install chromium
  E2E_BASE_URL=http://localhost:8080 npm run e2e      # PowerShell: $env:E2E_BASE_URL='http://localhost:8080'
  ```

  O E2E lê o código no Mailpit (`MAILPIT_URL`, padrão `http://localhost:8025`), então exige `SMTP_URL=smtp://mailpit:1025` e o profile `dev`. A busca de livros é mockada. Qualquer erro de console (inclusive violação de CSP) reprova o teste.

## Onde mora cada coisa

- **OpenAPI:** `docs/openapi.yaml`.
- **Links de compra:** `apps/api/src/buyLinks.ts` (mapa `LOJAS`); schema em `packages/shared/src/index.ts` (`BuyLinkSchema`, só `http(s)`).
- **Política de privacidade:** texto em `apps/api/policy/<versão>.md`, versão em `POLITICA_VERSAO_ATUAL` (shared) e data em `apps/api/src/policy.ts`. Ao mudar de forma relevante, crie o novo `.md`, suba a versão e a data; usuários aceitam de novo.
- **CSP e cabeçalhos:** `apps/web/snippets/seguranca.conf`. O hash do script inline do tema é calculado no build por `apps/web/scripts/csp.mjs`.

## Adicionar ou remover loja (`LOJAS`)

Em `apps/api/src/buyLinks.ts`, cada entrada é `{ loja, base, busca, afiliado? }`:

- `busca: { param: "q" }` gera `base?q=termo`; `busca: "slug"` gera `base/termo-com-hifens`.
- `afiliado: ["NOME_DA_VARIAVEL", "parametro"]` acrescenta o parâmetro só se a variável existir. Variável nova exige entrar no tipo `Afiliados`, em `apps/api/src/env.ts`, no `.env.example` e no `docker-compose.yml`.
- Remover é apagar a entrada. Ajuste `apps/api/test/buyLinks.test.ts`.

O Tomo só monta URLs de busca: não há chamada às lojas nem scraping.

## Afiliados

Se uma variável de afiliado estiver preenchida, o link da loja correspondente leva o código do Tomo, sem custo extra para o leitor. Os links saem com `rel="noopener noreferrer sponsored"` e a interface avisa que podem conter afiliação. A política de privacidade já menciona isso. Confirme as regras de cada programa de afiliados antes de preencher.

## Avisos conhecidos

- **URLs das lojas não totalmente confirmadas.** Os formatos de busca de Amazon, Mercado Livre, Shopee e Estante Virtual e os parâmetros de afiliado foram montados a partir do que se sabe delas, sem verificação contra cada loja. Teste os links antes de divulgar.
- **Google Books precisa de chave.** Sem `GOOGLE_BOOKS_API_KEY` a cota anônima é baixa e responde 429 com facilidade; a API cai para cache ou resultado vazio (descrições e o link do Google Books somem). Capas vêm da Open Library.
- **Cookie `Secure` e Safari em http.** Em produção (e no compose, que usa `NODE_ENV=production`) o cookie de sessão é `Secure`. Chrome e Firefox aceitam em `http://localhost`; o Safari não, então o login não persiste em `http://localhost:8080`. Use outro navegador ou HTTPS.
- **Limite de códigos por e-mail:** 5 por janela de 10 minutos, além do limite por IP (`AUTH_RATE_MAX`). Ao rodar o E2E várias vezes seguidas, o limite por IP pode atrapalhar: suba `AUTH_RATE_MAX` no `.env` local.
- **Mailpit no `.env` compartilhado:** `smtp://mailpit:1025` só resolve dentro do compose. Para a API no host, troque por `smtp://localhost:1025`.
