# ReleaseBot

ReleaseBot tracks software releases and sends a daily Telegram digest. Sign in with Google, connect a Telegram account, add subscriptions, and choose a delivery hour. Supported sources include GitHub releases, tags and commits, Docker Hub and GHCR image tags, npm packages and Rust crates.

ReleaseBot uses [Anyfeed](https://github.com/anyfeed-dev/anyfeed) for subscription previews and scheduled checks. [Run your own instance](#run-anyfeed) and point both the web app and the worker at it.

## What runs where

| Component         | Role                                                                               | Default port                     |
| ----------------- | ---------------------------------------------------------------------------------- | -------------------------------- |
| Web               | TanStack Start dashboard, Google sign-in, Telegram webhook and database migrations | 3000                             |
| PostgreSQL        | Users, subscriptions, notification settings and delivery state                     | 5432                             |
| Restate Server    | Durable execution, scheduling and service discovery                                | 8080 ingress, 9070 admin         |
| ReleaseBot worker | Restate handlers for checks and Telegram delivery                                  | 9080                             |
| Anyfeed           | Fetches upstream releases and returns JSON Feed data                               | 8080 in Docker, 3000 from source |

Only the web app needs a public HTTPS endpoint. Keep PostgreSQL, Restate, Anyfeed and the worker on a private network. The worker uses HTTP/2 and accepts unsigned requests by default.

## Run Anyfeed

When running ReleaseBot on the host, start the [Anyfeed Docker image](https://github.com/anyfeed-dev/anyfeed#run-with-docker) on loopback port 18080. This leaves port 8080 for Restate and 3000 for the web app. The example in `.env.example` uses this mapping. For an all-container deployment, use the [Docker network instructions](#build-and-run-with-docker) instead.

```sh
docker run -d --name anyfeed -p 127.0.0.1:18080:8080 ghcr.io/anyfeed-dev/anyfeed:latest
curl -fsS http://127.0.0.1:18080/health
curl -fsS 'http://127.0.0.1:18080/_/dynamic?format=jsonfeed' \
  -H 'Content-Type: application/json' \
  -d '{"source":{"type":"module","id":"npm-version","params":{"package":"is-number"}},"output":{"limit":1}}'
```

The last command should return one item from npm. It needs no token or Redis. To track GHCR tags, set `GITHUB_TOKEN` on Anyfeed only. See [Anyfeed configuration](https://github.com/anyfeed-dev/anyfeed#runtime-configuration) and [Dynamic API examples](https://github.com/anyfeed-dev/anyfeed/blob/master/docs/index.mdx#request-a-module-by-id).

## Configure a deployment

Use Node.js 22.12+ or 24 and the pnpm version pinned in `package.json`. Prepare an empty PostgreSQL database and a Restate Server. The commands below use Restate Server 1.6.0.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
openssl rand -hex 32
```

Put the generated value in `BETTER_AUTH_SECRET`. Generate another independent value for `TELEGRAM_BOT_API_SECRET_TOKEN`. Use different secrets for each environment. Keep `.env.local` out of source control.

| Server variable                            | How to set it                                                                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                             | PostgreSQL connection URL for both processes. The web app applies migrations from `./migrations` on startup.                             |
| `BETTER_AUTH_URL`                          | Public web origin, for example `http://localhost:3000` in development.                                                                   |
| `BETTER_AUTH_SECRET`                       | Random signing secret. Rotating it invalidates existing sessions.                                                                        |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth web application credentials. Register the web origin and the redirect URI `<origin>/api/auth/callback/google`.              |
| `DISABLE_SIGNUP`                           | Set to `1` to disallow new Google sign-ups.                                                                                              |
| `TELEGRAM_BOT_TOKEN`                       | Token from BotFather for both the web app and worker.                                                                                    |
| `TELEGRAM_BOT_API_SECRET_TOKEN`            | Webhook secret shared by the setup script and web app. Set it before exposing the callback. An empty value disables header verification. |
| `RESTATE_INGRESS_URL`                      | Restate ingress reachable from the web app, typically `http://localhost:8080` on the host.                                               |
| `ANYFEED_URL`                              | Base URL for both processes, without a trailing slash. ReleaseBot appends `/_/dynamic?format=jsonfeed`.                                  |

The following values are **public**. Vite embeds them in the web build. Restart the development server or rebuild the ReleaseBot image after changing them. Never pass a secret as a build argument or give it a `VITE_` prefix.

| Public variable                                  | Behavior                                                                                                                                                                 |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_GOOGLE_CLIENT_ID`                          | Set to the same public client ID as `GOOGLE_CLIENT_ID` for Google One Tap.                                                                                               |
| `VITE_TELEGRAM_BOT_USERNAME`                     | Username of the bot matching `TELEGRAM_BOT_TOKEN`, with or without a leading `@`. Both connection screens use it. A missing or invalid value disables the binding links. |
| `VITE_UMAMI_SCRIPT_URL`, `VITE_UMAMI_WEBSITE_ID` | Optional. Production builds load Umami only when both are supplied. Use a trusted HTTPS script URL and allow its origin in your content security policy.                 |

The sponsor and support pages describe the original service, including its pricing, benefits and contact details. Review them before operating a separate public instance.

## Run locally

Export the server variables in each shell, for example with `direnv allow` after reviewing `.envrc`. Vite also reads public settings from `.env.local`. Run these commands from the project root in separate terminals.

```sh
pnpm dev
```

```sh
pnpm dev:restate
```

Open [the dashboard](http://localhost:3000/dashboard). Check the migration logs before starting background checks. For production builds without Docker, run `pnpm build` and `pnpm build:restate`, then start `pnpm preview` and `node dist/restate/app.js` as separate processes with their runtime variables exported.

## Build and run with Docker

Build one ReleaseBot image and run it in two containers. Export the public variables in your shell before building.

| Service        | Start command                   | Port                  |
| -------------- | ------------------------------- | --------------------- |
| Web (default)  | `node .output/server/index.mjs` | 3000                  |
| Restate worker | `node dist/restate/app.js`      | 9080 (private HTTP/2) |

```sh
docker build -t releasebot \
  --build-arg VITE_GOOGLE_CLIENT_ID \
  --build-arg VITE_TELEGRAM_BOT_USERNAME \
  --build-arg VITE_UMAMI_SCRIPT_URL \
  --build-arg VITE_UMAMI_WEBSITE_ID .
```

Create the shared Docker network once and run Anyfeed without publishing its port. Both ReleaseBot containers use the exported `ANYFEED_URL`, overriding the host address in `.env.local`.

```sh
docker network create releasebot
docker run -d --name anyfeed --network releasebot ghcr.io/anyfeed-dev/anyfeed:latest
export ANYFEED_URL=http://anyfeed:8080
```

Attach your PostgreSQL and Restate containers to the same network before starting ReleaseBot. Use their network names in the runtime URLs, for example `http://restate:8080`. Inside a container, `localhost` refers to that container.

```sh
docker run -d --name web --network releasebot --env-file .env.local -e ANYFEED_URL \
  -p 127.0.0.1:3000:3000 releasebot
docker run -d --name worker --network releasebot \
  -e DATABASE_URL -e ANYFEED_URL -e TELEGRAM_BOT_TOKEN \
  releasebot node dist/restate/app.js
```

The worker command reads the three exported variables from your shell. Put an HTTPS reverse proxy in front of the web port for external access.

On Zeabur, deploy the same registry image digest to two services. Keep the default command for Web and override the worker's start command as shown above. Route traffic only to the port listed for each service. Two independent Git builds can produce different digests even at the same commit.

### Download the image from GitHub Actions

The [Docker workflow](.github/workflows/docker.yml) builds one image per architecture (Linux AMD64 and ARM64) and checks both entry points on pull requests to `main` or `master`. Pushes to those branches, `v*` tags and manual runs also save the images as downloadable artifacts for seven days. The workflow does not publish to a registry or deploy to Zeabur.

Set the public `VITE_*` values listed above in **Settings → Secrets and variables → Actions → Variables** before starting the build. GitHub Actions does not inherit Zeabur settings. Without a bot username, the downloaded image has no Telegram binding links. Keep runtime secrets out of the build.

Open **Actions → Docker**, select a successful push or manual run, and unzip the artifact for your architecture. For example, on AMD64, load the image once before using both `docker run` commands above.

```sh
docker load -i releasebot-linux-amd64.tar
```

## Register the worker and enable delivery

1. Register the worker's address as seen by Restate. The first command assumes both run on the host. When both run on the Docker network above, use `http://worker:9080` instead. Run the commands from a machine with access to the private admin and ingress ports.

   ```sh
   curl -fsS http://localhost:9070/deployments --json '{"uri":"http://localhost:9080"}'
   curl -fsS -X POST http://localhost:8080/SetupService/initialize
   curl -fsS -X POST http://localhost:8080/SetupService/getStatus
   ```

   Initialization creates `hourly-subscription-checker`. Repeating it returns `already_exists`. Check that the status includes `initialized: true` and a next execution time. Each hour the worker selects users scheduled for that UTC hour.

2. With the bot token and webhook secret exported, run `pnpm set-telegram-webhook`. Enter the public HTTPS origin and check the displayed URL before confirming. The script appends `/api/telegram/callback` and sets the webhook for that bot. Use a separate bot for testing.

3. Sign in, open **Channels**, and choose **Connect Telegram**. Tap Start in Telegram or send the displayed `/connect` command. Confirm the connected status, preview a subscription and choose a daily delivery time.

## Development checks

```sh
pnpm check:types
pnpm lint
pnpm test
pnpm dlx playwright@1.58.0 install chromium --only-shell
pnpm test:browser
```

`pnpm test` runs unit tests. Browser tests use their own Vitest configuration and Playwright Chromium. Run `pnpm format` before submitting changes. Optional reference docs can be downloaded with `pnpm gen:aidocs` and are ignored by Git.

## License

[MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the Geist fonts and MantineHub theme.
