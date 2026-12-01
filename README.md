# FullRotation

A web app that replaces the WhatsApp thread for a weekly recreational volleyball session (~20 people, a hall for 12, 10 needed to play).

**Live app:** https://full-rotation.brolnik1.workers.dev (UI in Polish by default, English available)

## The problem

Sign-ups got lost in the chat, nobody tracked who actually showed up, and splitting the group into two fair teams took ~10 minutes on-site. FullRotation gives every player a persistent account, which makes a no-show rule over the last 8 sessions possible, and gives the organizer a live screen to decide confirm or cancel.

## What it does

**Player**
- Signs up and logs in with email and password; sets name and primary/secondary position on a profile.
- Signs up for a training from a public link `/t/<id>`; lands on the main list (12 slots, first come first served) or the waitlist and sees which one.
- Withdraws before sign-ups close; sees the main list and waitlist, and the reason when blocked.

**Organizer** (role granted via SQL only, see [Organizer accounts](#organizer-accounts))
- Creates trainings and shares the public link; sees the full roster: main list, waitlist, no-response, blocked.
- Sets per-player ratings and generates two balanced teams (size difference at most 1, a setter in each team, rating gap reported honestly).
- Marks attendance after each training.

**Automatic rules (in the database and a Cloudflare cron every 15 minutes)**
- Sign-ups close 3 hours before the start; with 10 or more on the main list the training is confirmed, otherwise cancelled.
- A withdrawal after confirmation promotes the first waitlisted player, who takes the same team slot if teams exist.
- Two no-shows (a late withdrawal counts as one) in the trailing 8 completed trainings block the next sign-up; the block lifts after sitting out one training.

## How it was built

The project was built with an AI-assisted, document-driven workflow (10xDevs toolkit, Claude Code). The context documents live in the repo:

| Document | Purpose |
| --- | --- |
| [`context/foundation/prd.md`](context/foundation/prd.md) | Product requirements (FR-001..FR-024, user stories, access control, non-goals) |
| [`context/foundation/roadmap.md`](context/foundation/roadmap.md) | Milestone M-1 decomposed into 2 foundations and 8 vertical slices, all done |
| [`context/foundation/tech-stack.md`](context/foundation/tech-stack.md) | Stack selection |
| [`context/foundation/infrastructure.md`](context/foundation/infrastructure.md) | Hosting research and platform decision |
| [`context/deployment/deploy-plan.md`](context/deployment/deploy-plan.md) | Staged production deployment plan |
| [`context/foundation/test-plan.md`](context/foundation/test-plan.md) | Risk-based test plan and rollout (all 4 phases complete) |
| [`CLAUDE.md`](CLAUDE.md) | Instructions for the coding agent |

Each roadmap slice went through research, plan, implementation and review as its own change and pull request. The per-change folders are kept out of the public repo.

## Tech Stack

- [Astro](https://astro.build/) v7 - Server-first rendering
- [React](https://react.dev/) v19 - Interactive islands
- [TypeScript](https://www.typescriptlang.org/) v6
- [Tailwind CSS](https://tailwindcss.com/) v4 and shadcn-style UI primitives
- [Supabase](https://supabase.com/) - Auth, Postgres, RLS (the business rules live in SQL migrations and triggers)
- [Cloudflare Workers](https://workers.cloudflare.com/) - Hosting and the scheduled close job
- Vitest, `pg` and Playwright for tests; GitHub Actions for CI/CD

## Tests

| Layer | Command | What it proves |
| --- | --- | --- |
| Unit (Vitest) | `npm test` | Team-balance invariants, roster helpers |
| DB integration (Vitest + `pg`, local Supabase) | `npm run test:db` | Placement and the last-slot race, close/confirm/cancel, promotion, no-show lockout, RLS |
| End to end (Playwright) | `npx playwright test` | Sign-up places the player on the main list; sign-ups close at the right time |
| HTTP smoke | `npm run smoke` | Auth flow and organizer gating on every organizer page and API |

All of them run in CI on every PR; `ci`, `smoke` and `integration` are required checks on `main`. Details and patterns: [`context/foundation/test-plan.md`](context/foundation/test-plan.md).

## Prerequisites

- Node.js v22.14.0 (as specified in `.nvmrc`)
- npm (comes with Node.js)

## Getting Started

1. Clone the repository:

```bash
git clone https://github.com/barolski/10xDevs-full-rotation.git
cd 10xDevs-full-rotation
```

2. Install dependencies:

```bash
npm install
```

3. Set up Supabase and configure environment variables — see [Supabase Configuration](#supabase-configuration) below.

4. Create a `.dev.vars` file for local Cloudflare dev secrets:

```bash
cp .env.example .dev.vars
```

5. Run the development server:

```bash
npm run dev
```

## Available Scripts

- `npm run dev` - Start development server (Cloudflare workerd runtime)
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint with type-checked rules
- `npm run lint:fix` - Auto-fix ESLint issues
- `npm run format` - Run Prettier
- `npm test` - Run the Vitest unit tests (`src/**/*.test.ts`, Node environment, no database)
- `npm run test:db` - Run the database integration tests against local Supabase (`npm run db:start` first)
- `npm run smoke` - Smoke test the auth flow and organizer gating against a running server (`BASE_URL`, defaults to `http://localhost:4321`)

## Project Structure

```md
.
├── src/
│ ├── layouts/ # Astro layouts
│ ├── pages/ # Astro pages
│ │ └── api/ # API endpoints
│ ├── components/ # UI components (Astro & React)
│ └── assets/ # Static assets
├── public/ # Public assets
├── wrangler.jsonc # Cloudflare Workers config
```

## Supabase Configuration

This project uses [Supabase](https://supabase.com/) for authentication. Environment variables are declared via Astro's `astro:env` schema and are treated as **server-only secrets** — they are never exposed to the client.

### First-time setup (local, no cloud project needed)

Requires [Docker](https://www.docker.com/) and ~7 GB RAM.

1. Create your `.env` file:

```bash
cp .env.example .env
```

2. Initialize the local Supabase project (creates a `supabase/` config folder):

```bash
npx supabase init
```

3. Start the local stack (downloads Docker images on first run):

```bash
npx supabase start
```

4. Copy the credentials printed by the CLI into your `.env` and `.dev.vars`:

```
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_KEY=<anon key from CLI output>
```

5. To stop the stack when done:

```bash
npx supabase stop
```

The local Studio UI is available at `http://localhost:54323`.

This project uses Supabase Auth's built-in `auth.users` table, plus any application tables you add as version-controlled SQL migrations — see [Database Migrations](#database-migrations) below for the local authoring workflow.

### Using a cloud Supabase project instead

If you prefer to use a hosted Supabase project, add these variables to your `.env` and `.dev.vars` files:

| Variable       | Description                                                |
| -------------- | ---------------------------------------------------------- |
| `SUPABASE_URL` | Project URL from Supabase dashboard → Settings → API       |
| `SUPABASE_KEY` | `anon` public key from Supabase dashboard → Settings → API |

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<anon-key>
```

### Email confirmation in local development

By default Supabase requires email confirmation before a user can sign in. To skip this during local development:

1. Open the Supabase dashboard for your project
2. Go to **Authentication → Email → Confirm email**
3. Toggle it **off**

Users can then sign in immediately after sign-up without clicking a confirmation link.

### Database Migrations

Schema changes are version-controlled as SQL files under `supabase/migrations/`.

1. Generate a new timestamped migration file:

```bash
npm run db:new -- <name>
```

2. Hand-write the DDL in the generated file.

3. Re-apply all migrations (plus the seed script) against your local instance to verify:

```bash
npm run db:reset
```

4. Commit the migration file.

CI's `smoke` job already applies any committed migration automatically — it runs `supabase start` against a fresh instance on every run — so no separate CI step is needed to keep local and CI databases in sync.

#### Production deploys

The `deploy` job in `.github/workflows/ci.yml` automatically pushes any committed migrations to the linked production Supabase project on merge to `main`, before the Worker code deploys. This requires three repository secrets, set once:

| Secret                  | Where to find it                                                        |
| ----------------------- | ----------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | Supabase dashboard → Account → Access Tokens                            |
| `SUPABASE_DB_PASSWORD`  | Supabase dashboard → your project → Settings → Database                 |
| `SUPABASE_PROJECT_REF`  | Supabase dashboard → your project → Settings → API (or the project URL) |

If any of the three secrets is unset, the push step is skipped and the rest of the `deploy` job still runs.

> **Note:** `wrangler rollback` never reverts schema changes. Keep migrations backward-compatible for at least one deploy cycle so a Worker rollback doesn't break against newer schema.

### Organizer accounts

An account is an organizer when it has a row in `public.organizers`. Being an organizer adds permissions on top of a regular player account: organizers can still sign up for and play in trainings. No client can grant the role; it is managed with SQL only.

**Local and CI:** `supabase/seed.sql` creates an organizer account, `organizer@example.com` / `Organizer-Passw0rd!`, on every fresh `supabase start` and `npm run db:reset`. The seed is local-only and is never pushed to production.

**Production:** the person signs up normally, then the project owner runs this in the Supabase dashboard's SQL editor:

```sql
-- grant
insert into public.organizers (user_id) select id from auth.users where email = '<email>';

-- revoke
delete from public.organizers where user_id = (select id from auth.users where email = '<email>');
```

The change takes effect on the user's next request; no sign-out is needed.

### Trainings

`public.trainings` holds the trainings organizers create and share as `/t/<id>`. Access is enforced in the database, not only in the app:

- Any signed-in account can read trainings; `anon` has no access.
- Only organizers (`public.is_organizer()`) can insert or update them, and only the `title`, `starts_at`, `location` and `note` columns. Nobody can delete them.
- Any organizer can edit any training, not only their own (PRD FR-005: co-organizers, last write wins). `created_by` is informational.
- A trigger rejects a training that starts within 3 hours (`training_starts_too_soon`) and any edit once sign-ups have closed, 3 hours before the start (`training_signup_closed`).

**Local only:** to create a training whose sign-ups are already closed (for manual checks), bypass the trigger in a local SQL session. Never do this in production.

```sql
set session_replication_role = replica;
insert into public.trainings (title, starts_at, location) values ('Closed training', now() + interval '1 hour', 'Hall');
set session_replication_role = default;
```

### Player sign-ups

`public.signups` holds one row per sign-up attempt on a training, reached from the shared `/t/<id>` link.

- The main list holds **12** players; everyone after them is on the waitlist. Placement is **derived**, not stored: the main list is the first 12 _active_ sign-ups by `position`, so a withdrawal before sign-ups close pulls the next player up with no extra write. `MAIN_LIST_SIZE` in `src/lib/signups.ts` is mirrored by a comment in the migration.
- `position` is the queue number the database hands out in sign-up order, under a per-training advisory lock. Two players racing for the last slot are serialized; a unique index on `(training_id, position)` is the backstop.
- A player may hold **one active sign-up per training** (partial unique index) and **no two active sign-ups for trainings starting less than 120 minutes apart** (`overlapping_signup`). The waitlist counts, because a waitlisted player can be promoted.
- Signing up after the window closed is rejected (`signup_closed`). Withdrawing is **allowed by the database at any time** — a late withdrawal counts as an absence and a post-confirmation one promotes a waitlisted player, both owned by later slices — but the app only offers the button while sign-ups are open.
- A withdrawal never deletes the row: it flips `status` to `withdrawn` and stamps `withdrawn_at`. Signing up again inserts a new row with a fresh tail position, so nobody jumps the queue.
- Players read every **active** sign-up (both rosters, by name) but not anyone else's withdrawn rows; organizers read everything. Clients may name only `training_id` on insert and only `status` on update, so `position`, `user_id` and `withdrawn_at` cannot be forged.
- Dev-only visual gates: `/dev/training-kitchen-sink` and `/dev/profile-kitchen-sink` render every state of these views (both themes via `?theme=`). They 404 in a production build.

### Player profiles

`public.profiles` holds one row per account, created automatically by a trigger on `auth.users` (existing accounts were backfilled by the same migration). `auth.users` is not readable by client roles, so this table is what lets a roster name people.

- `nickname` is the name rosters show. It starts as the e-mail local part (`jan.kowalski91@example.com` → `jan.kowalski91`) and the player edits it on `/profile`.
- `first_name`, `last_name`, `primary_position` and `secondary_position` exist but are unused for now — they are filled by the player-positions-and-ratings slice.
- Every signed-in account can read every profile (the main list and waitlist name everyone on them); only the owner can update their own row. Clients have no insert or delete path at all.
- `public.player_ratings` holds the organizer-set rating (`numeric(3,1)`, 1.0–10.0). It is a separate table because column grants apply to the whole `authenticated` role: a player cannot read any rating, including their own, even by calling the database directly. `updated_by` and `updated_at` are set by a trigger, not by the client.
- `public.is_blocked(user, training)` is the hook for the no-show lockout. It returns `false` for everyone until the attendance slice fills it in; the sign-up path already calls it.

### Auth routes

| Route                 | Description                                                             |
| --------------------- | ----------------------------------------------------------------------- |
| `/auth/signin`        | Email/password sign-in form                                             |
| `/auth/signup`        | Email/password sign-up form                                             |
| `/auth/confirm-email` | Post-signup "check your inbox" page                                     |
| `/dashboard`          | Example protected page (redirects to `/auth/signin` if unauthenticated) |

Route protection is handled in `src/middleware.ts`. Add paths to the `PROTECTED_ROUTES` array there to require authentication.

## Deployment

This project deploys to [Cloudflare Workers](https://workers.cloudflare.com/).

1. Build the project:

```bash
npm run build
```

2. Deploy with Wrangler:

```bash
npx wrangler deploy
```

Set `SUPABASE_URL` and `SUPABASE_KEY` as secrets in your Cloudflare dashboard or via `npx wrangler secret put`.

## Smoke test

`scripts/smoke.mjs` is a dependency-free Node script that walks the whole auth flow (sign-up, sign-in, protected page, sign-out) and the organizer gate (anonymous / player / organizer) over HTTP. Run it against the dev server or the production preview after dependency upgrades.

It needs a **local** Supabase instance: the organizer steps sign in as the seeded `organizer@example.com` (see [Organizer accounts](#organizer-accounts)), which only exists locally and in CI.

The database-boundary steps call Supabase directly, bypassing the app, to check that RLS (not only the middleware) rejects a player. They need `SUPABASE_URL` and `SUPABASE_KEY` in the environment (CI passes them), and print `SKIP` without them.

1. Start local Supabase and apply the seed: `npm run db:start && npm run db:reset`.
2. Point `.dev.vars` at it: `SUPABASE_URL` = `API_URL` and `SUPABASE_KEY` = `ANON_KEY` from `npx supabase status -o env`.
3. Run the app and the smoke test:

```bash
npm run dev            # or: npm run build && npm run preview
BASE_URL=http://localhost:4321 npm run smoke
```

> **Warning:** `npm run build` copies `.dev.vars` into `dist/server/.dev.vars`, so a build made while `.dev.vars` pointed at a cloud project keeps using it in `npm run preview`. Rebuild after switching. Never run the smoke test against production Supabase: each run creates a real `smoke-*@example.com` account there.

> **Note:** the smoke script is a fast sanity check of the auth flow and the organizer gate. Business rules are covered by the Vitest unit tests (`npm test`), the database integration tests (`npm run test:db`) and the Playwright end-to-end tests (see [Tests](#tests)).

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and PR to `main`:

- **ci** - lint, `astro check`, unit tests (`npm test`) and build.
- **smoke** - starts a local Supabase via the Supabase CLI, builds, serves the production preview on the Cloudflare runtime and runs `npm run smoke`.
- **integration** - on one local Supabase, runs the database integration tests (`npm run test:db`) and the Playwright end-to-end tests.
- **deploy** - on merge to `main`: pushes migrations to production Supabase, then deploys the Worker.

## License

MIT
