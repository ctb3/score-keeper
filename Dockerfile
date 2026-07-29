# Serves the production build locally, and keeps the app portable if it ever
# moves off Amplify. Production is a static deploy — nothing runs this image.
#
#   docker build -t score-keeper .
#   docker run --rm -p 5183:80 score-keeper
#
# Port 5183 matches `npm run dev`, so the container shares an origin with the
# dev server and therefore sees the same saved games. localhost counts as a
# secure context, so the service worker and the install prompt both work.

FROM node:22-alpine AS build
WORKDIR /app

# Install against the lockfile alone first, so edits to src don't bust the layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine AS serve
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --spider -q http://localhost/index.html || exit 1
