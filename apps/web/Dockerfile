# Contexto de build = raiz do repositório:  docker build -f apps/web/Dockerfile .
# (precisa de packages/shared e brand/tokens.json)
FROM node:22-alpine AS build
WORKDIR /app
# shortcut: copia o repo todo (Dockerfile.dockerignore enxuga) e instala todos os workspaces; separar o cache de dependências se o build ficar lento.
COPY . .
RUN npm ci
RUN npm run build -w packages/shared && npm run build -w apps/web
# Hash do script inline do tema entra na CSP; pré-compressão para gzip_static.
RUN cd apps/web && node scripts/csp.mjs \
 && find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.svg' -o -name '*.html' -o -name '*.json' -o -name '*.webmanifest' \) -exec gzip -9 -k {} +

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/snippets/seguranca.conf /etc/nginx/snippets/seguranca.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
