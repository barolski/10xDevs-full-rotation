---
project: FullRotation
planned_at: 2026-09-18
status: planned
platform: Cloudflare Workers
source: context/foundation/infrastructure.md
---

# Cloudflare Workers — deploy plan

This is the Plan Mode deploy artifact for FullRotation, following the recommendation in [`context/foundation/infrastructure.md`](../foundation/infrastructure.md). It documents **what is planned**, not what has been executed — every checkbox below starts unchecked and should be ticked as each step is actually carried out.

## Current state (verified 2026-09-18)

- `wrangler.jsonc` already has `nodejs_compat` and a recent `compatibility_date` (2026-05-08) — this part of `infrastructure.md`'s "Getting Started" is already done.
- No `triggers.crons` block and no `scheduled()` export exist yet — confirmed by reading the shipped `@astrojs/cloudflare` entrypoint, which exports `fetch` only.
- No `trainings`/`sign_ups` tables or migrations exist in Supabase yet, and no FR-013/014/015 (auto-close sign-ups) logic exists in the codebase. The `scheduled()` handler planned below is therefore a **heartbeat stub**, not the real business logic — that's separate, future work.
- `context/foundation/tech-stack.md` still has the stale `deployment_target: cloudflare-pages` hint that `infrastructure.md`'s devil's-advocate section already flagged.
- CI (`.github/workflows/ci.yml`) has `ci` and `smoke` jobs but no deploy job, and no `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets exist anywhere in the repo yet.
- Current Astro Cloudflare adapter docs (checked live) show the custom-entrypoint pattern for adding a `scheduled()` handler imports `handle` from **`@astrojs/cloudflare/handler`** (not the older `@astrojs/cloudflare/entrypoints/server`, which stays fetch-only).
- Verified in two independent sources: `nodejs_compat` is not always sufficient for `@supabase/ssr` on `workerd` (known "dynamic require of 'stream' is not supported" failures even with the flag enabled) — a real risk to test against the deployed Worker, not just locally.
- `wrangler dev --test-scheduled` has had a known bug interacting with `assets`-binding configs (cloudflare/workers-sdk#9882); reportedly fixed, but this plan keeps a fallback verification path via `wrangler tail` after the first real deploy in case local testing is still flaky.

## Decisions

1. **Worker name**: rename from the starter default `10x-astro-starter` to **`full-rotation`**.
2. **Deploy mechanism**: **GitHub Actions** (`cloudflare/wrangler-action`) — consistent with `tech-stack.md`'s `ci_provider: github-actions` / `ci_default_flow: auto-deploy-on-merge`, not Cloudflare's native Git integration (Workers Builds).
3. **`scheduled()` scope**: heartbeat/log stub only for now (visible via `wrangler tail` and the Cloudflare dashboard), with a `TODO(FR-013/014/015)` marker for when the trainings/sign-ups schema exists. Full close/confirm/cancel business logic is out of scope for this deploy integration.
4. **Cloudflare Access**: deferred. Moot for now since GitHub Actions (deploy on `main` only) produces no per-branch preview URLs in this plan — nothing to gate yet.

## Prerequisites — before starting

Verify all of this before touching Stage 0. Nothing here is deploy-specific business logic — it's local/account setup that the rest of the plan assumes is already in place.

### Local tooling
- [ ] Node.js version matches the project's requirement (check `package.json`/README; Astro 7 needs a current LTS — `node --version` to confirm).
- [ ] Docker Desktop (or another Docker-API-compatible runtime) installed **and running** — required for `supabase start`, which both local dev and CI's `smoke` job rely on. First run downloads images and can take several minutes; do this once ahead of time, not mid-deploy.
- [ ] `npx wrangler --version` and `npx supabase --version` both work — both CLIs are already devDependencies (`wrangler ^4.131.1`, `supabase ^2.23.4`), so no global install is needed, just confirm `npx` resolves them.

### Cloudflare account
- [ ] A Cloudflare account exists and its email is verified (the free plan is sufficient for this MVP per `infrastructure.md`).
- [ ] A `workers.dev` subdomain is claimed for the account (Cloudflare dashboard → Workers & Pages prompts for this on first use if not already set) — the very first `wrangler deploy` fails without one.
- [x] Local auth decided: either `npx wrangler login` (interactive OAuth, for manual/debug deploys) or rely solely on a `CLOUDFLARE_API_TOKEN` env var (needed anyway for CI in Stage 4) — don't need both, but at least one. **Done**: logged in via `wrangler login` OAuth as `<account-email>`. Note: this OAuth token is broad-scoped (workers/d1/pages/ai/queues/etc.) — fine for local/manual use, but must **not** be reused as the CI secret; Stage 4 still needs its own narrowly-scoped API token.
- [x] `npx wrangler whoami` succeeds and prints the **Account ID** — this is the value that becomes the `CLOUDFLARE_ACCOUNT_ID` GitHub secret in Stage 4. **Account ID**: `<account-id>` (Account Name: "<account-email>'s Account").

### Supabase
- [ ] Local/CI parity: `npx supabase start` succeeds (needs Docker running per above) — this is the same ephemeral instance the `smoke` CI job spins up, so verifying it locally first avoids debugging CI failures blind.
- [ ] A real **hosted** Supabase project exists for production — separate from the local/CI ephemeral one. Create via the Supabase dashboard, or `npx supabase login` followed by `npx supabase projects create`.
- [ ] Production `SUPABASE_URL` and `SUPABASE_KEY` (anon/public key) retrieved from that hosted project's Settings → API — these are exactly the values Stage 4 sets via `wrangler secret put SUPABASE_URL` / `wrangler secret put SUPABASE_KEY`. Double-check it's the anon key, not the service-role key — `src/lib/supabase.ts` uses `createServerClient` with cookie-based session handling, not the elevated service-role client.

### GitHub
- [ ] Push/admin access to this repo to add Actions secrets (Settings → Secrets and variables → Actions) — required for Stage 3/4.
- [ ] Optional but convenient: `gh` CLI authenticated (`gh auth status`), so secrets can be set from the terminal (`gh secret set CLOUDFLARE_API_TOKEN`, `gh secret set CLOUDFLARE_ACCOUNT_ID`) instead of clicking through the dashboard.

### Local env files
- [ ] `.env` and `.dev.vars` exist locally (both gitignored, copied from `.env.example`) — already scaffolded in this repo. Routine local dev/CI uses the ephemeral local Supabase instance from `supabase start`, so these only need **real production** values filled in temporarily if deliberately testing against the hosted project before Stage 5 — never commit real values into either file.

## Staged checklist

### Stage 0 — Fix stale references
- [x] `context/foundation/tech-stack.md`: changed `deployment_target: cloudflare-pages` → `cloudflare-workers`; updated the "Deployment stays on the starter's own default (Cloudflare Pages)" sentence to explain the adapter dropped Pages support and targets Workers.
- [ ] `README.md` Deployment section: clarify that `wrangler.jsonc`'s `main` points at a custom entrypoint (not the adapter default), and that production deploys go through CI on merge to `main` — local `wrangler deploy` is a fallback/debug path only. **Deferred**: README already correctly says "Cloudflare Workers" (never had the stale Pages reference), and the entrypoint/CI wording would describe things that don't exist until Stage 1 (custom entrypoint) and Stage 3 (CI deploy job) land — updating it now would document a future state as if it were current. Will do this wording update as part of Stage 1 and Stage 3 respectively, not here.

### Stage 1 — Custom Worker entrypoint with `scheduled()` stub — ✅ done (2026-09-18)
- [x] Created `src/worker.ts`:
  ```ts
  import { handle } from "@astrojs/cloudflare/handler";

  export default {
    fetch: handle,
    scheduled(controller, _env, _ctx) {
      // TODO(FR-013/014/015): once the `trainings`/`sign_ups` schema exists,
      // replace this heartbeat with real sign-up close logic
      // (main list >=10 -> confirmed, <10 -> cancelled).
      console.log(
        `[scheduled] cron fired at ${new Date(controller.scheduledTime).toISOString()}, cron="${controller.cron}"`,
      );
    },
  } satisfies ExportedHandler<Env>;
  ```
  (`async` was dropped and the unused params prefixed with `_` to satisfy this repo's ESLint rules — `require-await` and `no-unused-vars`. `no-console` still warns, which is expected and fine since CI's `lint` script doesn't enforce zero-warnings.)
- [x] `wrangler.jsonc`: `"main"` changed from `"@astrojs/cloudflare/entrypoints/server"` to `"./src/worker.ts"`.
- [x] `wrangler.jsonc`: `"name"` changed from `"10x-astro-starter"` to `"full-rotation"`.
- [x] `wrangler.jsonc`: added `"triggers": { "crons": ["*/15 * * * *"] }` (15 min is well within the 3-hour close window; narrow it once FR-013 is actually implemented).
- [x] Ran `npx wrangler types` to generate `worker-configuration.d.ts` (provides the global `Env`/`ExportedHandler` types `src/worker.ts` needs) — added to `.gitignore` since it's a regenerable build artifact, same treatment as `.astro/`. Re-run this any time `wrangler.jsonc` bindings change.
- [x] Verified with a real build (`npm run build`, `npx astro check`, `npx eslint src/worker.ts`): 0 type errors, 0 lint errors on the new file, and `dist/server/entry.mjs` (the actual bundled Worker) contains the `scheduled` export with the heartbeat log — confirmed by grepping the built output, not just trusting the source compiled cleanly.

**Discovery not in the original plan**: the Astro Cloudflare adapter does **not** deploy directly from the repo-root `wrangler.jsonc`. `astro build` generates a redirected config at `dist/server/wrangler.json` (merging root `wrangler.jsonc` with adapter-computed values, e.g. `"main": "entry.mjs"` — the bundled version of `src/worker.ts`), and `.wrangler/deploy/config.json` points `wrangler deploy`/`wrangler dev` at that generated file. Practical implication: **`wrangler.jsonc` edits only take effect after a rebuild** — if `wrangler dev`/`deploy` seems to ignore a config change, run `npm run build` again first before assuming something is broken.

**Also noticed during the build** (worth a look before Stage 5, not blocking Stage 1): the adapter's build log shows `Enabling image processing with Cloudflare Images for production with the "IMAGES" Images binding` and `Enabling sessions with Cloudflare KV with the "SESSION" KV binding` — these bindings now appear in the generated `dist/server/wrangler.json` even though neither is declared in the root `wrangler.jsonc` and neither feature is used by this app yet. Appears to be a default of adapter v14.x. Flagged as a Stage 5 verification item: confirm this doesn't cause a deploy-time error if the Cloudflare account doesn't have Images/KV enabled, or provision them if it does.

### Stage 2 — Local verification — ✅ done (2026-09-18)
- [x] `npm run build` succeeds after the entrypoint change (already verified in Stage 1; re-confirmed here).
- [x] `wrangler dev --test-scheduled --port 8787` — ordinary pages render correctly: `GET /` → `200`, `GET /auth/signin` → `200`, `GET /dashboard` (no session) → `302` to `/auth/signin`. `handle`/ASSETS routing is unaffected by the custom entrypoint.
- [x] `curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*"` → `ok`, **and** confirmed in the `wrangler dev` log that the handler actually ran: `[scheduled] cron fired at 2026-09-18T10:06:26.685Z, cron="* * * * *"`. The known `assets`-binding bug (workers-sdk#9882) did **not** reproduce on this wrangler version (`4.131.1`) — local scheduled testing works cleanly, no fallback to Stage 5's `wrangler tail` needed for this check.
- [x] `npm run lint`/`npx astro check` — `src/worker.ts` specifically: 0 type errors (`astro check`), 0 lint errors, 1 expected `no-console` warning (already noted in Stage 1). The repo-wide `npm run lint` run surfaces ~1090 pre-existing CRLF/prettier errors across unrelated files (Windows line-ending mismatch, not introduced by this work) — out of scope for this deploy plan, left untouched.

### Stage 3 — CI/CD: deploy job in GitHub Actions — ✅ done (2026-09-18)
- [x] Added a `deploy` job to `.github/workflows/ci.yml`: `needs: [ci, smoke]`, `if: github.ref == 'refs/heads/main' && github.event_name == 'push'`; steps: checkout → setup-node@22 → `npm ci` → `npx astro sync` → `npm run build` (with `SUPABASE_URL`/`SUPABASE_KEY` secrets, same as the existing `ci` job) → `cloudflare/wrangler-action@v4` with `apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}`, `accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}`, `command: deploy`. YAML syntax validated (`js-yaml` parse, no errors). Since the project's own `wrangler` devDependency is already installed via `npm ci`, `wrangler-action` picks that up rather than downloading its own version — no `wranglerVersion` pin needed.
- [x] The `deploy` job only runs for `push` events on `main` (via its `if:`); pull-request builds still run `ci`/`smoke` but never reach `deploy` — consistent with the decision not to build preview deploys in this plan.

**Bug found and fixed, not in the original plan**: the workflow's top-level triggers were `on.push.branches: [master]` / `on.pull_request.branches: [master]`, but this repo's actual (and only) branch is `main` (confirmed via `git branch -a` / `git remote show origin`). **This meant the entire CI workflow — `ci` and `smoke` jobs included — never ran on this repo**, since GitHub Actions never fired the trigger for a branch that doesn't exist. Fixed both triggers to `[main]` as part of this stage, since the new `deploy` job would otherwise inherit the same dead trigger. Worth flagging: this also means `ci`/`smoke` have likely never actually executed against real pushes/PRs on this repo before now — the next push to `main` or open PR will be the first real run, so don't assume they're "known-green" just because they were configured correctly in isolation.

### Stage 4 — Manual gates (human only, outside this plan's automated execution) — ✅ done (2026-09-18)
- [x] Create/verify the Cloudflare account and project namespace. **Done** — verified via `wrangler whoami` (Stage 0/Prerequisites): account "<account-email>'s Account", Account ID `<account-id>`.
- [x] Generate a **scoped** API token (Dashboard → Account API Tokens → "Edit Cloudflare Workers" template, limited to this account/resource, no DNS/billing) — per the "tokens are scoped, not master keys" rule in `CLAUDE.md`. **Done (2026-09-18)** — created by hand in the dashboard using the "Edit Cloudflare Workers" template, scoped to the single account (not "All accounts"). Grants: Account Settings (read), Workers Scripts (edit), Workers KV Storage (edit), Workers R2 Storage (edit), Zone → Workers Routes (edit, all zones). Kept KV Storage edit deliberately — the adapter auto-injects a `SESSION` KV binding (see Stage 1 note) that a deploy may need to provision. R2/Zone Routes are unused by this app but come bundled with Cloudflare's own template; still far narrower than the broad local `wrangler login` OAuth session (which has AI/containers/email-routing/etc. scopes) — good enough for "scoped, not master key."
- [x] Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as GitHub repo secrets. **Done (2026-09-18)** — installed `gh` CLI (`winget install --id GitHub.cli`), authenticated via `gh auth login --web` (scopes: `gist`, `read:org`, `repo` — sufficient for repo secrets), then `gh secret set CLOUDFLARE_API_TOKEN` / `gh secret set CLOUDFLARE_ACCOUNT_ID` against `barolski/10xDevs-full-rotation`. Verified with `gh secret list` — both present.
- [x] Set real production secrets: `wrangler secret put SUPABASE_URL` and `wrangler secret put SUPABASE_KEY`. **Done (2026-09-18)** — ran both non-interactively using the values already in `.env`, under the already-authenticated broad OAuth `wrangler` session (not the scoped CI token — this was a manual, one-off local action, explicitly confirmed before running). Verified via `wrangler secret list --name full-rotation`: both `SUPABASE_URL` and `SUPABASE_KEY` present as `secret_text`.

  **Side effect worth noting**: the Worker `full-rotation` didn't exist on Cloudflare yet, so the first `secret put` auto-created an empty Worker shell with that name to attach the secret to (`wrangler` prompted "There doesn't seem to be a Worker called 'full-rotation'. Do you want to create a new Worker...", auto-confirmed non-interactively). No code is deployed to it yet — that's still Stage 5's `wrangler deploy`. Mentioning this so it isn't a surprise if the Worker shows up in the dashboard before the "real" first deploy.

### Stage 5 — First production deploy and verification — ✅ done (2026-09-18)
- [x] Merge to `main` → CI `deploy` job ran `wrangler deploy`. First attempt (`35334465845`) failed at the `ci` job's `npm run lint` step — see the CI fix noted under Stage 3/discoveries below. Second attempt (`35334805366`) passed all three jobs (`ci`, `smoke`, `deploy`). **Production URL: `https://full-rotation.brolnik1.workers.dev`**.
- [x] `wrangler tail` during the next cron fire — confirmed. Heartbeat logged at the very first scheduled fire after deploy: `"*/15 * * * *" @ 18.09.2026, 12:45:36 - Ok` / `(log) [scheduled] cron fired at 2026-09-18T10:45:36.000Z, cron="*/15 * * * *"`. The mitigation for the "`scheduled()` silently not firing" risk in `infrastructure.md`'s risk register is now proven to work, not just planned.
- [x] Light manual HTTP checks against the production URL: `GET /` → `200`, `GET /auth/signin` → `200`, `GET /dashboard` (no session) → `302` → `/auth/signin`. Did **not** run `scripts/smoke.mjs` against production, as planned (would create a real user in the live Supabase project).
- [x] Confirmed via the `wrangler deploy` output itself (not the dashboard UI) that the trigger is active: `Deployed full-rotation triggers (0.72 sec)` / `schedule: */15 * * * *`, and the live heartbeat above is fire-history proof.
- [x] Confirmed `wrangler deploy` handles the adapter-injected bindings cleanly: it detected `env.SESSION` (KV Namespace) wasn't provisioned yet, auto-created a new KV namespace (`full-rotation-session`) during deploy, and continued — no failure. `env.IMAGES` (Cloudflare Images) bound without needing separate provisioning. Both now show under "Your Worker has access to the following bindings" on every deploy.

**Extra fix made during this stage, not in the original plan**: the first deploy attempt failed CI at `npm run lint` with `@typescript-eslint/no-unsafe-*` errors on `controller.cron`/`controller.scheduledTime` in `src/worker.ts`. Cause: `worker-configuration.d.ts` (from `wrangler types`, providing the `ScheduledController`/`Env` types) is gitignored and was only ever generated locally — CI never generated it, so `controller` resolved to `any` and tripped the unsafe-access rules that passed cleanly on my machine. Fixed by adding `npx wrangler types` as a step (after `npm ci`, before lint/build) in all three CI jobs (`ci`, `smoke`, `deploy`). Lesson: a gitignored generated-types file needs to be regenerated in CI too, not just locally — "it lints clean on my machine" isn't sufficient when the type source is a local-only artifact.

**Extra fix made during this stage, requested after initial verification**: `wrangler deploy`'s output included a warning that Cloudflare enables **Preview URLs** by default (a per-version public preview link) once `workers_dev` is implicitly on and `preview_urls` isn't set in `wrangler.jsonc` — independent of, and not prevented by, the earlier decision to skip GitHub-integration-based branch previews. Since that earlier decision's whole premise was "this deploy path produces no preview URLs," leaving Wrangler's own Preview URLs feature on would have quietly contradicted it. Fixed by adding `"preview_urls": false` to `wrangler.jsonc` and redeploying (`0886904`) — confirmed the warning is gone from the redeploy log and the URL/cron schedule are otherwise unchanged.

### Stage 6 — Close-out
- [ ] Keep this document's checkboxes in sync with what's actually been done.
- [ ] If a class of problem worth remembering shows up during execution (e.g. an actual confirmed/denied `nodejs_compat` + `@supabase/ssr` failure on this project) — add it to `context/foundation/lessons.md` (create the file if it doesn't exist yet).

## External integrations and edge cases

- **Supabase + `nodejs_compat`**: a known, two-source-confirmed issue with `@supabase/ssr` on `workerd` (dynamic-require failures) even with the compat flag on. Mitigation: Stages 2/5 explicitly test the full auth flow (not just static pages) against the deployed Worker, not only locally against mocked Supabase (which is all today's CI `smoke` job covers).
- **`wrangler dev --test-scheduled` + `assets` binding**: known, recently-fixed bug (workers-sdk#9882) — this plan has an explicit fallback (Stage 2 → Stage 5) instead of blocking on local verification.
- **Silent missing `scheduled()`**: addressed via the heartbeat + `wrangler tail` as the first real post-deploy check, per the mitigation already described in `infrastructure.md`'s risk register.
- **Rollback vs. Supabase migrations**: `wrangler rollback [deployment-id]` only reverts Worker code, never Supabase schema — keep migrations backward-compatible for at least one deploy cycle.
- **Secrets**: local `.dev.vars`/`.env` already exist and are gitignored; this plan only adds the production equivalent via `wrangler secret put` — no secrets in the repo or CI YAML beyond names.
- **No preview deploys**: a deliberate choice (GitHub Actions instead of Cloudflare's native Git integration) — noted here so it isn't a surprise later that PRs don't get preview URLs.

## End-to-end verification

1. `npm run lint && npx astro check && npm run build` — all green.
2. `wrangler dev` + manually hit `/`, `/auth/signin`, try `/dashboard` without a session (redirect) — behaves the same as before the entrypoint change.
3. `wrangler dev --test-scheduled` + curl on `/cdn-cgi/handler/scheduled` — heartbeat appears in the log (or the known issue is documented per Stage 2).
4. After merge: CI `deploy` job is green, `wrangler tail` shows the first cron heartbeat within 15 minutes, a manual curl against the production URL returns correct statuses.
5. This document's checkboxes reflect the actual state of the work.
