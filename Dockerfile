FROM node:22-alpine AS build
WORKDIR /app

COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN corepack enable && pnpm install --frozen-lockfile

COPY . .

# URL publica da API (embutida no bundle do navegador). Vazio = fallback para o hostname atual:8081.
ARG VITE_LABS_API_URL=""
ENV VITE_LABS_API_URL=$VITE_LABS_API_URL
ENV NITRO_PRESET=node-server
RUN pnpm run build

FROM node:22-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# O build atual gera o servidor em dist/index.js e os assets em dist/public.
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json

# Container roda sem privilegios de root.
USER node

EXPOSE 3000
CMD ["node", "dist/index.js"]
