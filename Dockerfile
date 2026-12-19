# syntax=docker/dockerfile:1

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH="${PNPM_HOME}:${PATH}"
WORKDIR /app
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* ./
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS source
COPY . .

FROM source AS build
# These values are public and embedded in the browser bundle.
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_TELEGRAM_BOT_USERNAME
ARG VITE_UMAMI_SCRIPT_URL
ARG VITE_UMAMI_WEBSITE_ID
RUN NITRO_PRESET=node_server pnpm build

FROM source AS worker-build
RUN pnpm build:restate

FROM node:24-slim AS worker
WORKDIR /app
ENV NODE_ENV=production
COPY --from=worker-build /app/dist/restate ./dist/restate
COPY package.json LICENSE ./
EXPOSE 9080
CMD ["node", "dist/restate/app.js"]

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
COPY migrations ./migrations
COPY LICENSE THIRD_PARTY_NOTICES.md ./
COPY src/ui/shadcn-blue-theme/LICENSE ./src/ui/shadcn-blue-theme/LICENSE
COPY public/fonts/OFL.txt ./public/fonts/OFL.txt
COPY --from=build /app/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
