# ReleaseBot acceptance

## 1. Project summary

TanStack Start web app in `src/routes`, PostgreSQL persistence, and a separate Restate worker in `src/restate`.

## 2. Environment

Use an isolated source copy without any developer `.env*` files or inherited service credentials. Install with `pnpm install --frozen-lockfile`. Start a disposable `postgres:17-alpine` container with a synthetic password and a loopback port selected after checking availability. Build with `pnpm build`; run `PORT=<unused-port> HOST=127.0.0.1 pnpm preview`. The web server applies migrations on startup. Set all server variables explicitly to local services or synthetic values. Never connect to production.

Use `lsof -nP -iTCP:<port> -sTCP:LISTEN` before starting. Record ports, process IDs and container names per run; terminate only those resources at teardown. No shared volumes or existing containers may be deleted.

## 3. Auth

Seed a synthetic user and a short-lived Better Auth session in the disposable database. Sign its cookie using only the isolated test secret, then inject it into a fresh browser context. Confirm `/api/auth/get-session` returns that synthetic user and `/dashboard` stays authenticated. No production cookies or interactive OAuth login.

## 4. Surfaces

Web: production build at the isolated loopback URL. Use Playwright for automation, screenshot capture and DOM/network evidence. CLI: Docker Web and Worker startup, worker discovery and Restate scheduling only on disposable services.

## 5. Project probes & quick navigation

Check `/`, `/support`, `/sponsor`, `/dashboard`, and `/dashboard/channels`. Open the Getting Started Telegram modal from `/dashboard`. Record configured bot labels and deep-link destinations, the missing-config state, and production analytics script attributes. Seed connected/unconnected Telegram states separately. Compare old and new code with the same synthetic user and viewport.

## 6. Known constraints

Google OAuth, actual Telegram delivery and Anyfeed require external services; do not claim those paths were exercised by local UI verification. VITE variables are build-time values, so configuration variants need separate builds. Restate admin/ingress and worker endpoints must stay private.
