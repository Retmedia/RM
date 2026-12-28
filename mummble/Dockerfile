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
CMD ["node", "server.js"]
