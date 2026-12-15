# ssh2 has no prebuilt native for Node 26 and its C++ build fails there, so the
# dependency install + build runs on Node 24; the runtime stays on bun.
FROM node:24-slim AS build
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends python3 make g++ unzip curl ca-certificates >/dev/null && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@12 && curl -fsSL https://bun.sh/install | bash && ln -sf /root/.bun/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
RUN pnpm install --frozen-lockfile
RUN pnpm run build

FROM oven/bun:1.4.5
RUN apt-get update -qq \
    && apt-get install -y -qq --no-install-recommends ca-certificates curl sqlite3 docker-cli openssh-client >/dev/null \
    && install -d /usr/share/postgresql-common/pgdg \
    && curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \
    && echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt trixie-pgdg main" > /etc/apt/sources.list.d/pgdg.list \
    && apt-get update -qq \
    && apt-get install -y -qq --no-install-recommends postgresql-client-19 >/dev/null \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
EXPOSE 5199
CMD ["bun", "run", "packages/api/dist/index.js"]
