# Storyble app profile

_Last checked: 2026-12-18, at commit 716fe6a_

## What it is

Storyble is a "fold and pass" story game for groups. The game's creator writes
an opening line. Each player then adds one sentence after seeing only the
sentence before it, and the whole story is revealed at the end. It's a
mobile-first web app (installable as a PWA) with optional push notifications.

## Main user flows

1. **Create** (`/create`): nickname, opening line, number of rounds, optional
   turn timeout. Returns a game code.
2. **Join** (`/` with a code, or a shared link `/?code=...`): nickname, then the
   lobby.
3. **Lobby** (`/game/[id]/lobby`): the creator (`join_order` 1) starts the game
   once there are at least 2 players.
4. **Play** (`/game/[id]/turn` and `/game/[id]/waiting`): each turn shows only
   the previous sentence.
5. **Reveal** (`/game/[id]/reveal`, `/story/[id]`): the full story, reactions,
   sharing and a PDF download.
6. **Admin** (`/admin`): password login, dashboard, games list, NPS scores.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| State | Zustand (theme). The player's ID and game code are in `sessionStorage` (`fold_player_id`, `fold_game_code`) |
| Database | Neon Postgres through `@neondatabase/serverless` (`lib/db.ts`) |
| Rate limiting | Upstash Redis (`lib/ratelimit.ts`) |
| Push | Web Push with VAPID keys (`lib/push.ts`, `worker/`) |
| Hosting | Vercel. A cron job calls `/api/cron/timeout` daily at 09:00 UTC (`vercel.json`) |

## Repos

Just this one: `rochaib/storyble`.

## Commands

| What | Command | Needs services? | Time |
|---|---|---|---|
| Install | `npm ci` | No | About 1 minute |
| Type check | `npx tsc --noEmit` | No | About 3 s |
| Fast tests (unit and mocked API) | `npx vitest run --project unit --project api` | No | About 2 s, 61 tests |
| Start the local test stack | `test-stack/up.sh`, then `. test-stack/env.sh` | Docker | About 6 s |
| Integration tests | `npx vitest run --project integration` | The local test stack | Under 1 s, 2 tests |
| End-to-end tests | `npx playwright test --config e2e/playwright.config.ts` (add `--project desktop` for half the time) | The local test stack. Playwright starts the app itself | About 25 s per project, 8 tests |
| Stop the local test stack | `test-stack/down.sh` | | |
| Build | `npx next build` | No (CI gives it a placeholder `DATABASE_URL`) | |

The pre-push hook (`.husky/pre-push`) runs the type check and the fast tests.

**Local test stack** (`test-stack/`, see its README): a throwaway Postgres and
Redis in Docker, behind the same HTTP interfaces the app uses in production
(Neon and Upstash). Every run starts from an empty, freshly migrated database
held in memory. If Docker isn't running, start it (`dockerd &`) or report that
the integration and end-to-end layers couldn't run. If Playwright can't find its
browser and one is preinstalled, set `PLAYWRIGHT_CHROMIUM_PATH` to it (in Claude
cloud sessions: `/opt/pw-browsers/chromium`).

## Test layers

| Layer | Where | Notes |
|---|---|---|
| Unit | `__tests__/unit/` | Pure functions in `lib/` |
| Mocked API | `__tests__/api/` | Route handlers with `__tests__/helpers/mock-db.ts` (`createMockSql().whenQuery(/regex/).returns([...])`) and `mock-request.ts`. A query with no matching mock returns `[]` |
| Integration | `__tests__/integration/` | Real Postgres (the local test stack, or Neon in `ci-main.yml`), wiped after each test |
| End-to-end | `e2e/tests/` | Playwright, mobile (Pixel 5) and desktop. Helpers in `e2e/tests/helpers.ts` |
| Components | None yet | jsdom and Testing Library are installed, but Vitest has no project for them. UI bugs need one added |

CI runs the type check, fast tests and build on pull requests
(`.github/workflows/ci-pr.yml`), plus integration and end-to-end tests on the
local test stack. On `main` (`ci-main.yml`) it runs them all against the Neon
test database.

## Data and accounts

Use test data only: the local test stack, whose values in `test-stack/env.sh`
are all local dummies (admin password `local-admin`). `ci-main.yml` also has a
separate Neon test database and test Redis (`TEST_DATABASE_URL`,
`TEST_UPSTASH_*` secrets). Never use production data, and
never read `.env` files.

## How turns work (read before touching game logic)

- `games.current_round` starts at 1. The player whose turn it is, is
  `activePlayers[current_round % activePlayers.length]`, where active players are
  ordered by `join_order`. So in round 1 the second player goes first, because
  the creator wrote the opening line.
- This calculation is repeated in `app/api/turns/route.ts`,
  `app/api/games/[id]/turn/route.ts`, `app/api/games/[id]/route.ts` and
  `app/api/cron/timeout/route.ts`. A change to it must change all of them.
- The timeout cron deactivates the player who ran out of time and moves to the
  next round **without saving a sentence**, so a round can have no turn row.
- Statuses: `lobby`, `active`, `complete`, `expired`, `archived`, `locked`,
  `closed`.

## Fragile areas

From the history of fix commits:

- Turn rotation: off-by-one errors in the player index (`97eaa49`).
- Lobby: detecting the creator, and polling after the game starts (`1f14650`).
- Reveal: callbacks firing twice when the animation is skipped (`abfe205`).
- Admin API: status filters and status codes (`47d56f9`, `75bd2f1`).
- Hydration and SSR guards around `localStorage` and the theme (`b7d88ad`,
  `7189728`).

## Conventions

- API routes return `NextResponse.json({ error: '...' }, { status })` for
  errors.
- SQL uses the tagged template from `lib/db.ts`, never string concatenation.
- Tests sit in `__tests__/` and mirror the app's folders. Mocked API tests
  describe the route, as in `describe('GET /api/games/[id]/turn')`.
- Commit messages: `fix: ...`, `feat: ...`, `test: ...`.

## Issues

- Bugs are tracked in this repo's GitHub Issues, using the bug report form.
- Labels: `sev:*` (severity), `status:*` (where it stands), `source:*` (who found
  it), `bug`.
- **Owner:** `rochaib`. Only the owner adds `agent:fix`, which starts a medicode
  fix.
- The pinned "Bug dashboard" issue summarizes open bugs.

## Automation

`medicode-fix.yml` runs medicode and fix-verifier when the owner adds
`agent:fix`, and `medicode-daily.yml` triages new reports and rebuilds the bug
dashboard every day. They act as the medicode GitHub App. Setup and how to turn
them off: `.claude/automation.md`.
