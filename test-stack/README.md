# Local test stack

A throwaway Postgres and Redis in Docker, behind the same HTTP interfaces
Storyble uses in production, so the app and its integration and end-to-end
tests run with no Neon or Upstash account, no secrets and no shared data.

| Service | Port | Stands in for |
|---|---|---|
| `postgres` (Postgres 17, data in memory) | 5432 | The Neon database |
| `neon-proxy` (`neon-proxy/server.mjs`) | 4444 | Neon's HTTP (`neon()`) and WebSocket (`Pool`) endpoints |
| `redis` + `redis-http` ([serverless-redis-http](https://github.com/hiett/serverless-redis-http)) | 8079 | Upstash Redis's REST API |

Everything listens on `127.0.0.1` only.

## Use

```bash
test-stack/up.sh          # start, and apply migrations/ to an empty database
. test-stack/env.sh       # point the app and tests at it
npx vitest run --project integration
npx playwright test --config e2e/playwright.config.ts
test-stack/down.sh        # stop; the database is discarded
```

`npm run stack:up` and `npm run stack:down` do the same as the scripts.
The admin password on the local stack is `local-admin`.

## How the app finds it

`lib/neon-local.ts` points the Neon driver at `NEON_LOCAL_PROXY` when that
variable is set. It's ignored on Vercel production (`VERCEL_ENV=production`),
so it can never redirect real traffic. The Upstash client just uses
`UPSTASH_REDIS_REST_URL`.

The proxy always connects to the stack's own Postgres, whatever connection
string the client sends. It's for tests only.

## Requirements

Docker with Compose, and Node.js 22 on the host (`up.sh` installs the proxy's
two dependencies, `pg` and `ws`, into `neon-proxy/node_modules` the first time).
