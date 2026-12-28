FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile --ignore-scripts
COPY server ./server
COPY worker/index.js worker/mediaInput.js worker/quality.js ./worker/
RUN mkdir /work && chown node:node /work
USER node
ENV NODE_ENV=production TMPDIR=/work
CMD ["node", "worker/index.js"]
