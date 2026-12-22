# T-27 — ADR-012: one image with the API and the built web app (PS §13).
# Build:  docker compose build   ·   Run: docker compose up --build

FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json .nvmrc tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci
COPY packages/shared packages/shared
COPY apps/web apps/web
# Map tiles are read by the web app at build time (PS §13); empty = OpenStreetMap default.
ARG MAP_TILE_URL=""
ARG MAP_TILE_ATTRIBUTION=""
RUN MAP_TILE_URL="$MAP_TILE_URL" MAP_TILE_ATTRIBUTION="$MAP_TILE_ATTRIBUTION" \
    npm run build --workspace @geoassets/shared --workspace @geoassets/web

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    PHOTO_DIR=/data/photos \
    WEB_DIST=/app/apps/web/dist
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# Production dependencies of the API and shared package only (sharp brings its Linux binary);
# no TypeScript, Vite, React or test tools.
RUN npm ci --omit=dev --workspace @geoassets/api --workspace @geoassets/shared --include-workspace-root \
    && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/web/dist apps/web/dist
COPY apps/api/src apps/api/src
COPY data/boundary data/boundary
COPY scripts/build-shared.mjs scripts/photos.mjs scripts/
RUN mkdir -p /data/photos && chown -R node:node /data
USER node
WORKDIR /app/apps/api
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Migrations are idempotent (boundary included), then the server starts.
CMD ["sh", "-c", "node src/db/cli.ts migrate && exec node src/server.ts"]
