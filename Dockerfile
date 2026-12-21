# AI assistance: originally written by Sander Sirge with Claude Code (Anthropic, Nov 2026); Nginx
# config update assisted by GitHub Copilot (auto mode, GPT-6, Dec 2026). Reviewed and tested by the developer.
#
# BELIEF frontend image: builds the Angular app, then serves it with non-root Nginx,
# which also proxies /api and /uploads to the backend (nginx/belief.conf).
FROM docker.io/library/node:24.23.0@sha256:9a870218441ce75f25e49dff2ab2a8eefd47004b77da810b4b51986adf4cffcc AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts skips the Husky Git-hook setup, which has no use in an image.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build -- --configuration production

# nginx/nginx-unprivileged, not the old nginxinc/ name: that one stopped at 1.30.6 (Oct 2026) when the image
# moved, and kept being pulled without updates.
FROM docker.io/nginx/nginx-unprivileged:stable-alpine@sha256:b21a4fb0c5ab736b3f6f6f268d1b99880a1e5b3d45bab58791280ec317aaa25d
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/belief.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/FE/browser /usr/share/nginx/html
EXPOSE 8080
