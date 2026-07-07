# Stage 1: Build stage
FROM cgr.dev/chainguard/node:latest-dev AS builder
USER root
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@latest --activate
COPY package.json pnpm-lock.yaml tsconfig.json ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build
RUN pnpm prune --prod

# Stage 2: Production runtime stage
FROM cgr.dev/chainguard/node:latest-dev AS runtime
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

USER node
EXPOSE 3000
CMD ["dist/server.js"]
