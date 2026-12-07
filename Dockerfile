# AI assistance: originally written by Sander Sirge with Claude Code (Anthropic, Nov 2026); H5 Nginx
# config update assisted by GitHub Copilot (auto mode, GPT-6, Dec 2026). Reviewed and tested by the developer.
#
# BELIEF frontend image: builds the Angular app, then serves it with non-root Nginx,
# which also proxies /api and /uploads to the backend (nginx/belief.conf).
FROM docker.io/library/node:24.23.0 AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts skips the Husky Git-hook setup, which has no use in an image.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build -- --configuration production

FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/belief.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/FE/browser /usr/share/nginx/html
EXPOSE 8080
