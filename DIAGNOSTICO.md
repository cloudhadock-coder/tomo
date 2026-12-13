# Diagnóstico do perfil (antes de qualquer correção)

Base: `main` em 7b2fcf6. Linha de base: 36 testes da API, 27 do web e 6 E2E passando.
Reprodução em Chromium contra a API e o Postgres reais (banco isolado `tomo_fix`).

## Onde o perfil é lido e exibido

| Arquivo | O que toca |
|---|---|
| `apps/web/src/api.ts` | `GET /me`, `DELETE /me`, `GET /me/export`, `GET /me/profile`, `PATCH /me/profile` |
| `apps/web/src/auth.tsx` | contexto `useAuth`: `perfil`, carregar, atualizar, limpar; aplica o tema |
| `apps/web/src/pages/Perfil.tsx` | `Avatar` (local), formulário (avatarUrl, nome, bio, meta), tema, conta |
| `apps/web/src/pages/Painel.tsx` | `perfil.nome` na saudação; meta via `/stats` |
| `apps/web/src/Shell.tsx` | só `tutorialVisto`; não mostra nome nem foto |
| `apps/web/src/prefs.ts`, `index.html` | tema em `localStorage` |
| `apps/api/src/routes/me.ts` | `GET/PATCH /me/profile`, `GET /me/export`, `DELETE /me`, `GET /stats` |
| `apps/api/src/routes/auth.ts` | `POST /auth/verify` cria o perfil |
| `apps/api/src/serialize.ts`, `prisma/schema.prisma`, `packages/shared/src/index.ts` | formato, tabela e schemas Zod do perfil |

Não há upload: o "avatar" é uma URL digitada, gravada em `Profile.avatarUrl`.

## 1. Perfil só aparece na aba Perfil

**Causa:** `Shell.tsx` não renderiza nome nem avatar, e o componente `Avatar` é uma função local de `Perfil.tsx`. O estado já é global (`AuthProvider`), então não é problema de propagação. O nome também aparece na saudação do Painel; a foto e a bio, só no Perfil.

## 2. Salvamento "falha"

**O caminho feliz funciona.** Payload, validação Zod, rota, serialização e schema do banco batem: salvar nome, bio, meta e tema retornou 200 e persistiu após recarregar.

Falhas reproduzidas ou lidas no código:

1. **Causa principal (reproduzida):** um valor inválido no campo "URL do avatar" (ex.: `www.exemplo.com/eu.jpg`, sem `https://`) impede o envio do formulário inteiro. Nome, bio e meta não são salvos, e o único aviso é o texto pequeno sob o campo do avatar.
2. **Erro silencioso (código):** se `GET /me/profile` falha, `auth.tsx` só faz `console.error`. A aba Perfil fica sem formulário, sem aviso e sem "tentar de novo".
3. Não há estado "salvando" nem confirmação persistente; só um toast.
4. Configuração (reproduzido, não é bug): abrir o app por `127.0.0.1` ou outra porta dá 403 `ORIGEM_INVALIDA`.

Não sabemos qual mensagem o usuário viu no relato original. Se o erro não for o item 1, é preciso o status e o corpo do `PATCH` na aba Rede.

## 3. Imagem não carrega

1. **`falhou` nunca volta a `false`** (`Avatar` em `Perfil.tsx`). A prévia usa o valor do campo a cada tecla; a URL parcial dá erro no `<img>` e as iniciais ficam mesmo depois de a URL estar completa e correta.
2. **CSP x validação:** a API aceita `http://`, mas o nginx envia `img-src 'self' https: data:`. No build de produção essa imagem é bloqueada.
3. Hipóteses não verificadas: URL de página em vez de arquivo de imagem; servidor que recusa acesso sem `Referer`.

MIME, tamanho e CORS não se aplicam: o app nunca recebe o arquivo, só o endereço.

## Decisões para a correção

- O campo "URL do avatar" sai da tela e a foto passa a ser um upload que fica só no `sessionStorage`. Isso elimina as falhas 2.1 e 3.
- A coluna `avatarUrl` e o que já está gravado nela não são apagados nem alterados; só deixam de ser exibidos.
- A CSP não permite `blob:`: a foto é convertida para `data:` no próprio navegador.
