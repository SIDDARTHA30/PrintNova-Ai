# PrintNova AI

PrintNova AI is a self-service printing kiosk platform with a React web app, a
Node.js API, a background worker, a kiosk agent, and shared TypeScript code.
The default configuration runs locally with demo providers and SQLite; live
payment, SMS, AI, cloud storage, and physical kiosk hardware require separate
credentials and setup.
  ## Homepage Preview

![PrintNova AI Homepage](screenshots/homepage.png)

## Project layout

| Path | Purpose |
| --- | --- |
| `apps/web` | React, TypeScript, Vite, and Tailwind web application |
| `services/api` | Express API, Prisma schema, database seed, and API tests |
| `services/worker` | Background cleanup worker |
| `services/kiosk-agent` | Kiosk hardware agent (mock adapters by default) |
| `packages/shared` | Shared types, pricing, and prompt utilities |
| `docs` | Architecture, setup, security, and operations documentation |

## Requirements

- Node.js 22 or newer (Node.js 22 or 24 LTS recommended)
- npm 10 or newer

## First-time setup

Run commands from the repository root. Install dependencies from the committed
lockfile and create the API's local environment file:

```powershell
npm ci
Copy-Item services\api\.env.example services\api\.env
```

For macOS/Linux, use `cp services/api/.env.example services/api/.env` instead.
The API reads **`services/api/.env`**, not a root-level `.env`. The example
selects demo AI, payment, and OTP providers, local file storage, and the local
SQLite database, so no external credentials are needed for development.

Generate the Prisma client, create the local database schema, and load demo
records:

```sh
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
```

`prisma:push` is intended for local development. Use reviewed migrations and a
managed database for production rather than pushing a development schema.

## Run locally

Open separate terminals in the repository root:

```sh
npm run dev:api
```

```sh
npm run dev:web
```

The web app is at <http://localhost:3000>. The API listens at
<http://localhost:5000>; its health endpoint is `/health`, readiness endpoint
is `/ready`, and interactive API docs are at `/api-docs`.

Optional services can be started in their own terminals:

```sh
npm run dev:worker
npm run dev:kiosk-agent
```

The worker and kiosk agent need the API/database to be configured and running.
The kiosk agent uses mock hardware adapters by default. Physical printing and
scanning require Linux, CUPS/SANE, and the configuration described in
[`docs/HARDWARE_SETUP.md`](docs/HARDWARE_SETUP.md).

## Build and test

```sh
npm run build
npm test
```

`npm run build` builds the shared package first, then the API, web app, worker,
and kiosk agent. `npm test` runs the API's local tests and kiosk-agent tests.
The Gemini integration test makes a real external API request and is kept
separate; run it only after configuring `GEMINI_API_KEY` and
`AI_PROVIDER=gemini` in `services/api/.env`:

```sh
npm --workspace @printnova/api run test:integration
```

For focused checks, use `npm run test:api`, `npm run test:kiosk-agent`, or
`npm run build:web`.

## Demo workflow

1. Start the API and web app, then open <http://localhost:3000>.
2. Log in using demo student phone `9876543210` and the OTP configured by
   `DEFAULT_DEMO_OTP` (default: `123456`). Demo admin phone: `9999999999`.
3. Use Print Hub to upload a document and create a print job.
4. Use the kiosk simulator to enter the pickup PIN and exercise the mock print
   flow.

Seed data is created by `npm run prisma:seed`. Do not use demo accounts,
credentials, or provider settings in a deployed environment.

## Environment and production safety

- Keep real credentials only in the ignored `services/api/.env` file or a
  deployment secret manager. Never commit `.env` files.
- The example JWT values are placeholders. Replace them with distinct,
  randomly generated secrets before any non-demo deployment.
- Set up and validate production database, storage, AI, payment, OTP, HTTPS,
  and kiosk credentials before deployment. `DEMO_MODE=false` alone does not
  configure those providers.
- See [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md),
  [`docs/PRODUCTION_SETUP.md`](docs/PRODUCTION_SETUP.md), and
  [`docs/SECURITY.md`](docs/SECURITY.md) before deploying.

## Additional documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API architecture](docs/API_ARCHITECTURE.md)
- [Print flow](docs/PRINT_FLOW.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
