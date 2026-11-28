FROM node:20-alpine AS api-deps
WORKDIR /app/apps/api
COPY apps/api/package*.json ./
RUN npm ci

FROM node:20-alpine AS web-deps
WORKDIR /app/apps/web
COPY apps/web/package*.json ./
RUN npm ci

FROM node:20-alpine AS api-builder
WORKDIR /app/apps/api
COPY --from=api-deps /app/apps/api/node_modules ./node_modules
COPY apps/api/ ./
RUN npx prisma generate && npm run build

FROM node:20-alpine AS web-builder
WORKDIR /app/apps/web
COPY --from=web-deps /app/apps/web/node_modules ./node_modules
COPY apps/web/ ./
ENV NEXT_PUBLIC_API_URL=""
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=10000
ENV API_PORT=4000
RUN apk add --no-cache openssl
COPY --from=api-builder /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=api-builder /app/apps/api/dist ./apps/api/dist
COPY --from=api-builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=api-builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=web-builder /app/apps/web/.next/standalone ./apps/web
COPY --from=web-builder /app/apps/web/.next/static ./apps/web/.next/static
COPY boot.sh ./boot.sh
RUN chmod +x ./boot.sh
EXPOSE 10000
CMD ["./boot.sh"]
