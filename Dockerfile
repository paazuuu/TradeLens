# TradeLens の画面（Next.js）。API は backend/Dockerfile。使い方は DEPLOYMENT.md の「VPS で動かす」。
FROM node:22-slim AS build
WORKDIR /app
ENV HUSKY=0 NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1

# 依存を先に入れてレイヤキャッシュを効かせる。
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
# HOSTNAME: Docker が入れるコンテナ名ではなく、すべてのアドレスで待ち受ける。
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
