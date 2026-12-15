# syntax = docker/dockerfile:1

ARG NODE_VERSION=22.21.1
FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="NestJS/Prisma/Playwright"

WORKDIR /app

ENV NODE_ENV="production" \
    PORT=8080 \
    PLAYWRIGHT_BROWSERS_PATH=/app/ms-playwright

FROM base AS build

ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential node-gyp openssl pkg-config python-is-python3 && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

COPY package-lock.json package.json ./
RUN npm ci --include=dev

COPY . .

RUN npx prisma generate && npm run build

FROM base

RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y openssl && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

COPY --from=build /app /app

RUN npx playwright install --with-deps chromium

EXPOSE 8080
CMD ["npm", "run", "start:prod"]
