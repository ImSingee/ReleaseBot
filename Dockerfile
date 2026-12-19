# syntax=docker/dockerfile:1

FROM node:26-slim AS base
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* ./
RUN npm install --global --no-audit --no-fund "$(node -p 'require("./package.json").packageManager')"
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

FROM base AS runner
ENV NODE_ENV=production
ENV HOST=0.0.0.0
COPY migrations ./migrations
COPY package.json LICENSE THIRD_PARTY_NOTICES.md ./
COPY src/ui/shadcn-blue-theme/LICENSE ./src/ui/shadcn-blue-theme/LICENSE
COPY public/fonts/OFL.txt ./public/fonts/OFL.txt
COPY --from=build /app/.output ./.output
COPY --from=worker-build /app/dist/restate ./dist/restate
# Web is the default. Run the worker separately with node dist/restate/app.js.
EXPOSE 3000 9080
CMD ["node", ".output/server/index.mjs"]
