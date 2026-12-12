# Relatório: perfil, foto de sessão e sininho de promoções

Branch `fix/perfil-foto-sino`, sem merge na `main`. Detalhes do diagnóstico em `DIAGNOSTICO.md`.

## Causa de cada problema

| Problema | Causa |
|---|---|
| Salvamento falha | O caminho feliz funcionava. Um valor inválido no campo "URL do avatar" bloqueava o formulário inteiro, com um aviso pequeno só naquele campo. Além disso, a falha ao carregar o perfil era silenciosa (só `console.error`). |
| Imagem não carrega | O avatar era uma URL digitada. O estado de erro do `<img>` nunca reiniciava, e a CSP do nginx bloqueava `http://`, que a API aceitava. |
| Perfil só na aba Perfil | O `Shell` não mostrava nome nem foto, e o `Avatar` era local de `Perfil.tsx`. |

Não sabemos qual mensagem de erro motivou o relato original. Se não foi a do avatar, é preciso o status e o corpo do `PATCH` na aba Network.

## O que foi alterado

- **Salvamento:** campo de URL removido; estados salvando, salvo e erro; "Tentar de novo" quando o perfil não carrega.
  `pages/Perfil.tsx`, `auth.tsx`, `Shell.tsx`.
- **Foto:** JPG, PNG ou WEBP até 5 MB, recortada em quadrado de até 256 px, em JPEG, só no `sessionStorage`; apagada ao sair, excluir a conta ou expirar a sessão.
  `lib/foto.ts`, `ui/Avatar.tsx`, `auth.tsx`, `pages/Perfil.tsx`.
  *Por que `sessionStorage`:* a imagem comprimida tem poucas dezenas de KB e a regra pedida (dura a aba) é o comportamento nativo dele. IndexedDB persistiria depois de fechar a aba e exigiria mais código.
- **Perfil em todas as telas:** `useProfile` (`hooks.ts`) sobre o contexto já existente, e `components/UserBadge.tsx` no cabeçalho, painel, estante e resenha.
- **Sininho:** `components/Sininho.tsx`, `lib/promocoes.ts`; interesses na tela de perfil.
- **Backend:** interesses no perfil; tabelas `promocoes` e `promocoes_lidas`; migration `20261212183848_interesses_promocoes`; `prisma/seed.sql`; `GET /promocoes`, `POST /promocoes/:id/lida`, `POST /promocoes/lidas`; export e exclusão LGPD cobrem os dados novos.
- **Política de privacidade:** nova versão `2026-12`.
- **Também:** `docs/openapi.yaml`, `README.md`, `BuyLinks.tsx` (lista de lojas reutilizada no sininho), `Tabs.tsx`, `Button.tsx`, `BookResult.tsx`.

## Como aplicar no seu banco de desenvolvimento

Os testes usaram um banco separado (`tomo_fix`). O banco `tomo` não recebeu a migration.

```powershell
npm run db:migrate
```

```powershell
npm run db:seed
```

No Docker, a API aplica a migration ao subir; o seed é manual e traz **preços ilustrativos**, que não devem ir para produção como ofertas reais.

## Critérios de aceitação (marcados pelo QA)

- [x] Salvar nome, bio, meta e tema persiste após recarregar.
- [x] Erro de salvamento aparece na tela.
- [x] Foto enviada aparece no perfil e em todas as telas autenticadas.
- [x] Foto some ao fechar a aba e não aparece em outro navegador.
- [x] Nenhuma requisição de upload de imagem (todas as requisições inspecionadas).
- [x] Arquivo acima do limite e formato inválido são rejeitados com mensagem.
- [x] Sininho filtra pelos interesses e a contagem atualiza.
- [x] Sem rolagem horizontal em 360 px, com modo escuro, alto contraste e fonte muito grande.
- [x] Axe sem violações em perfil, cabeçalho e painel do sininho (claro e escuro, com e sem alto contraste).

Última regressão: `npm test` 85/85 (API 51, web 34), `npm run build` ok, `npm run e2e` 26/26. O E2E exige `npm run build` antes e leva cerca de 2 min por causa do limite de 300 requisições por minuto da API.

## Bugs encontrados e corrigidos

| Quem achou | Bug | Dono |
|---|---|---|
| Review | Política de privacidade desatualizada; schema de parâmetro duplicado | Back |
| Review | `disabled` durante o salvamento tirava o foco do teclado; envio duplo ao digitar; foco perdido ao marcar como lida; várias live regions repetidas | Front |
| Review | Dois `GET /promocoes` por carga; aviso de afiliação duplicado | Front |
| QA | Abas do Painel estouravam 360 px com fonte muito grande (já existia na `main`) | Front |
| QA | Título longo sem espaços estourava a Biblioteca | Front |
| QA | Foco caía num parágrafo vazio ao abrir o sininho | Front |

Sugestão do Review não aplicada: `alt=""` no avatar ao lado do nome, porque o pedido exige `alt` descritivo.

## Fora do escopo e riscos

- **Política 2026-12 é um rascunho para você revisar.** O novo aceite só é registrado no próximo login; sessões ativas (até 30 dias) não são avisadas.
- A coluna `avatarUrl` continua no banco e no export, mas não é mais exibida. Quem usava avatar por URL passa a ver as iniciais.
- Os gêneros vindos da Open Library são em inglês e o seed é em português: pela estante, o filtro casa mais por autor.
- Promoções não têm validade nem tela de cadastro.
- A CSP foi testada por simulação, sem nginx. A imagem Docker não foi reconstruída.
- Não testados: Firefox, Safari, aba duplicada ou restaurada (o navegador pode restaurar o `sessionStorage`).
- O esqueleto do `UserBadge` quase só aparece após o login; no recarregamento, a tela "Carregando…" o cobre.

## Atalhos (`shortcut:`)

- `apps/api/src/routes/promocoes.ts`: filtra a tabela inteira em memória; levar para SQL e expirar ofertas quando crescer.
- `apps/web/src/lib/promocoes.ts`: interesses separados por vírgula ("Sobrenome, Nome" vira dois).
- `apps/web/src/Shell.tsx`: no celular, o rótulo do menu não acompanha a fonte grande.
- `packages/shared/src/index.ts`: versão da política fixa em código (já existia).

## Ambiente

O Docker Desktop não iniciava. Foram renomeadas duas pastas de sockets antigos em `%LOCALAPPDATA%`: `Docker\run` (para `run.bak` e `run.bak2`) e `docker-secrets-engine` (para `docker-secrets-engine.bak`). Podem ser apagadas se o Docker seguir funcionando.
