FROM node:24-alpine AS base

LABEL org.opencontainers.image.source=https://github.com/count-collab/count-collab

WORKDIR /app

RUN npm install --global bun@1.4.4

FROM base AS dependencies

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

FROM dependencies AS build

ARG BUILD_COMMIT=unknown
ARG BUILD_BRANCH=unknown
ARG PUBLIC_POSTHOG_PROJECT_TOKEN=""
ARG PUBLIC_POSTHOG_HOST=""

ENV BUILD_COMMIT=$BUILD_COMMIT
ENV BUILD_BRANCH=$BUILD_BRANCH

COPY . .

RUN PUBLIC_POSTHOG_PROJECT_TOKEN=$PUBLIC_POSTHOG_PROJECT_TOKEN \
    PUBLIC_POSTHOG_HOST=$PUBLIC_POSTHOG_HOST \
    bun run build

FROM base AS production-dependencies

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --production --frozen-lockfile

FROM base AS runtime

ARG BUILD_COMMIT=unknown
ARG BUILD_BRANCH=unknown

ENV NODE_ENV=production
ENV LOG_LEVEL=info
ENV BUILD_COMMIT=$BUILD_COMMIT
ENV BUILD_BRANCH=$BUILD_BRANCH

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/scripts/migrate.ts /app/scripts/cleanup-inactive-counters.ts ./scripts/
COPY --from=build --chown=node:node /app/src/lib/db/migrations ./src/lib/db/migrations
COPY --from=build --chown=node:node /app/src/lib/db/schema.ts ./src/lib/db/schema.ts
COPY --from=build --chown=node:node /app/src/lib/dashboard-grid.ts ./src/lib/dashboard-grid.ts
COPY --from=build --chown=node:node /app/src/lib/server/counter-limits.ts ./src/lib/server/counter-limits.ts
COPY --chown=node:node package.json server.js ./

RUN printf '%s\n' '0 3 * * * cd /app && bun --env-file=/tmp/count-collab-cron.env run scripts/cleanup-inactive-counters.ts >> /proc/1/fd/1 2>&1' > /etc/crontabs/node \
    && chmod 0644 /etc/crontabs/node

# server.js hosts Socket.IO; `node build` serves the app without live updates
RUN printf '%s\n' \
    '#!/bin/sh' \
    ': "${DATABASE_URL:?DATABASE_URL must be set}"' \
    'umask 077' \
    'printf "DATABASE_URL=%s\n" "$DATABASE_URL" > /tmp/count-collab-cron.env' \
    'crond -l 2' \
    'exec node server.js' \
    > /usr/local/bin/container-entrypoint \
    && chmod 0755 /usr/local/bin/container-entrypoint

EXPOSE 3000

USER node

CMD ["/usr/local/bin/container-entrypoint"]
