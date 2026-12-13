# Private game server. Runs on any container host; settings come from environment variables.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/client/package.json apps/client/
RUN npm ci --workspace=packages/shared --workspace=apps/server
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN npm --workspace=packages/shared run build && npm --workspace=apps/server run build

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/client/package.json apps/client/
RUN npm ci --omit=dev --workspace=packages/shared --workspace=apps/server && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/server/dist apps/server/dist
COPY apps/server/drizzle apps/server/drizzle
USER node
# node directly, not npm, so it receives the stop signal and closes connections cleanly.
CMD ["node", "apps/server/dist/private/main.js"]
