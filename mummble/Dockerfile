FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg curl ca-certificates bzip2 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY scripts ./scripts
RUN sh scripts/get-model.sh
COPY . .
RUN mkdir -p /data && chown node:node /data
ENV DATA_DIR=/data NODE_ENV=production
USER node
VOLUME /data
HEALTHCHECK --interval=30s --timeout=5s CMD curl -fsS http://localhost:${PORT:-3000}/healthz || exit 1
CMD ["node", "server.js"]
