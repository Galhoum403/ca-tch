FROM node:22-bookworm-slim AS builder
WORKDIR /app
# ImageMagick powers scripts/optimize-assets.mjs (asset thumbnails/pruning)
RUN apt-get update && apt-get install -y --no-install-recommends imagemagick && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/shared ./shared
COPY --from=builder /app/server ./server
COPY --from=builder /app/server.js ./server.js
RUN mkdir -p /app/data/backups && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "server.js"]
