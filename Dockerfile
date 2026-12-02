FROM node:22.23.5-bookworm-slim AS api
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app/api
COPY api/package.json api/package-lock.json ./
COPY api/prisma ./prisma
RUN npm ci
COPY api/ ./
CMD ["./node_modules/.bin/tsx", "src/main.ts"]

FROM node:22.23.5-bookworm-slim AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
