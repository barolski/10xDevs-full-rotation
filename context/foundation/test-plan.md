# Test Plan

> Phased test rollout for this project. Strategy is frozen at the top
> (§1–§5); cookbook patterns at the bottom (§6) fill in as phases ship.
> Read before writing any new test.
>
> Refresh: re-run `/10x-test-plan --refresh` when stale (see §8).
>
> Last updated: 2026-11-19

## 1. Strategy

Tests follow three non-negotiable principles for this project:

1. **Cost × signal.** The cheapest test that gives a real signal for the
   risk wins. Do not promote to e2e because e2e "feels safer." Do not put a
   vision model on top of a deterministic visual diff that already catches
   the regression.
2. **User concerns are first-class evidence.** Risks anchored in "the
   team is worried about X, and the failure would surface somewhere in
   <area>" carry the same weight as PRD lines or hot-spot data.
3. **Risks are scenarios, not code locations.** This plan documents *what
   could fail* and *why we believe it's likely* — drawn from documents,
   interview, and codebase *signal* (churn, structure, test base). It does
   NOT claim to know which line owns the failure. That knowledge is
   produced by `/10x-research` during each rollout phase. If the plan and
   research disagree about where the failure lives, research is the
   ground truth.

Hot-spot scope used for likelihood weighting: `src/`, `supabase/`, `scripts/`
(docs, archive, build output excluded). The 30-day window returned 0 commits
(last commit 2026-10-09), so a 60-day window (21 commits) is used; likelihood
ratings rely on it plus roadmap and interview.

## 2. Risk Map

The top failure scenarios this project must protect against, ordered by
risk = impact × likelihood. Risks are failure scenarios in user / business
terms, not test names. The Source column cites the *evidence that surfaced
this risk* — never a specific file as "where the failure lives" (that is
research's job, see §1 principle #3).

| # | Risk (failure scenario) | Impact | Likelihood | Source (evidence — not anchor) |
|---|-------------------------|--------|------------|--------------------------------|
| 1 | A player lands on the wrong list: more than 12 people end up on the main list, or someone is waitlisted while a spot is free, especially when several players take the last spot at once. | High | Medium | interview Q1; PRD US-01, FR-007, NFR (sign-up confirmation within ~1s); hot-spot dir `src/pages/api` (18 changes/60d) |
| 2 | A training is closed or resolved wrongly: sign-ups close at the wrong time or never, or the confirm/cancel outcome disagrees with the 10-player threshold. | High | Medium | interview Q1; PRD US-02, FR-013–015; tech-stack.md `has_background_jobs: true` (scheduled close is a setup step beyond starter defaults) |
| 3 | The no-show lockout misfires: a blocked player can still sign up, or an innocent player is blocked (8-training window, cancelled trainings counted, waitlisted players accruing a counter, late withdrawal not counted). | High | Medium | interview Q1 (players on wrong lists incl. blocked); PRD FR-009, FR-022–024, US-01 |
| 4 | After a withdrawal the wrong player is promoted from the waitlist, or the replacement does not take the vacated slot in the same team / the lone setter is not reassigned. | Medium | Medium | PRD FR-016, FR-019; hot-spot dir `src/lib` (list and sign-up logic churn); roadmap S-04, S-06 |
| 5 | Team generation returns an unbalanced split: size difference above 1, no setter, or a silent success instead of a refusal stating how far the rating threshold is exceeded. | Medium | Low | PRD FR-017–020; PRD primary success criterion (teams with no manual fixes) |
| 6 | Authorization abuse: a player sees the organizer-only breakdown (no-response / blocked), calls organizer APIs (attendance, team generation), or acts on another player's sign-up. | High | Medium | PRD Access Control, FR-011/012; CLAUDE.md (RLS is the real security boundary); hot-spot dirs `src/pages/organizer` (27 changes/60d), `src/pages/api` (18) |

### Risk Response Guidance

| Risk | What would prove protection | Must challenge | Context `/10x-research` must ground | Likely cheapest layer | Anti-pattern to avoid |
|------|-----------------------------|----------------|--------------------------------------|-----------------------|-----------------------|
| #1 | The main list never exceeds 12; order is first-come; sign-up, withdraw and re-sign-up leave a consistent list, including under concurrent attempts for the last spot. | "One or two sequential sign-ups working means the cap holds." | Where placement is decided (SQL vs app), concurrency mechanism, persisted state | integration against local Supabase | Expected values lifted from the implementation; sequential happy path only |
| #2 | At 9, 10 and 12 sign-ups the training ends `cancelled`, `confirmed`, `confirmed`; no sign-ups are accepted after close; re-running the close is harmless. | "A correct final status means the close happened at the right moment." | Close mechanism (cron / trigger), timezone handling, idempotence on re-fire | integration for the decision, contract check for the schedule | A mocked clock that never exercises the 3-hour boundary; asserting end state only |
| #3 | A player with 2 no-shows in the trailing 8 completed trainings is blocked with a stated reason and unblocked after sitting one out; cancelled trainings and waitlist time never count; a late withdrawal counts like a no-show. | "Two no-shows always block" (window and cancellations change the answer). | Source of truth for the counter, definition of a completed training, where the block reason is produced | integration (rule is SQL-only; see Phase 1 research) | Re-deriving the rule inside the test; no window-edge cases |
| #4 | After a main-list withdrawal the first waitlisted player is promoted; after teams exist the replacement takes the same team slot; when the lone setter leaves, a substitute is set in that team. | "Promotion is just appending to the main list." | Waitlist ordering, slot inheritance, behavior before vs after team generation | integration | Covering only the pre-team-generation path |
| #5 | Team sizes differ by at most 1; with too few setters a fallback is marked substitute; `balanced` and `exceededBy` report the average-rating gap against the 0.5 target truthfully (generation never refuses). | "A successful generation means a good split." | Whether generation is a pure function, where the threshold lives | unit (deterministic, invariant-based) | Asserting one fixed output instead of invariants over varied rosters |
| #6 | A player gets 401/403 on organizer routes and cannot read organizer-only data; enforcement also holds at the RLS layer, not only in middleware. | "Middleware gating means the data is protected." | RLS policies per table, API route inventory, how the organizer check is evaluated | integration (SQL/RLS) plus HTTP smoke | Testing through the UI only; asserting status codes without comparing returned data |

## 3. Phased Rollout

Each row is a discrete rollout phase that will open its own change folder
via `/10x-new`. Status moves left-to-right through the values below; the
orchestrator updates Status as artifacts appear on disk.

| # | Phase name | Goal (one line) | Risks covered | Test types | Status | Change folder |
|---|------------|-----------------|---------------|------------|--------|---------------|
| 1 | Runner and pure rule logic | Initialize the test runner and prove the team-balance invariants (size, setter, average-gap flag) without a database. Lockout window/threshold edges moved to Phase 2: the rule is SQL-only. | #5 | unit | complete | context/archive/2026-11-19-testing-runner-and-rule-logic/ |
| 2 | Database integration | Prove placement, close/confirm-cancel, promotion, the no-show lockout (window, threshold, late withdrawal, reset) and RLS on real data in local Supabase. | #1, #2, #3, #4, #6 | integration | complete | context/archive/2026-11-19-testing-database-integration/ |
| 3 | HTTP authorization and critical flow | Extend smoke with organizer gating and add one e2e: sign-up, close, confirmed. | #6, #1, #2 | smoke/HTTP, e2e (single flow) | complete: e2e setup + #1 seed + #2 close-window (PR #37); smoke organizer gating, all 8 organizer pages/APIs, anon + player. The e2e "confirmed" path is deliberately left to integration (`close-training.test.ts`, 9/10/12 matrix): ten players in a browser add a ~3 min wait and no new signal. | — (no change folder; run standalone via `/10x-e2e`) |
| 4 | Quality-gates wiring | Lock the floor in CI so the suites above block merges. | cross-cutting | gates | complete: `integration` CI job (DB integration + e2e on one local Supabase) shipped in PR #40; `ci`, `smoke` and `integration` are required status checks on `main` (branch protection set 2026-11-20, admins not enforced) | — (no change folder; run standalone) |

No AI-native phase: the rules are deterministic and no signal was identified
that classic tests cannot provide cheaply (cost × signal).

## 4. Stack

| Layer | Tool | Version | Notes |
|-------|------|---------|-------|
| unit | Vitest | 5.1.1 (checked: 2026-11-19) | Standalone `vitest.config.ts`, Node env, `@` alias, `src/**/*.test.ts`. Integration layer: next row. |
| DB integration | Vitest + `pg` against local Supabase (`npm run db:start`) | `pg` 8.23.1 (checked: 2026-11-19) | Second config `vitest.db.config.ts` (`tests/db/**/*.test.ts`, files run serially), `npm run test:db`. Never skips: fails loudly naming `npm run db:start` when the stack is down, and refuses any non-localhost database. Runs locally and in the CI `integration` job. |
| HTTP smoke | `scripts/smoke.mjs` | — | Dependency-free auth-flow check; Phase 3 extends it. |
| e2e | Playwright Test | 1.65.1 (checked: 2026-11-19) | `playwright.config.ts` (build + preview `webServer`, port 4321 / `E2E_PORT`), `setup` project + `storageState`, specs in `tests/e2e/`. Runs locally and in the CI `integration` job. Details: `context/foundation/test-stack.md` `## E2E`. |
| API mocking | not needed | — | Real local Supabase preferred over mocks. |

**Stack grounding tools (current session):**
- Docs: none — Context7 not available in current session; checked: 2026-11-19
- Search: none — Exa.ai not available in current session; checked: 2026-11-19
- Runtime/browser: Claude in Chrome — possible e2e/verification surface in Phase 3, not used; checked: 2026-11-19
- Provider/platform: Linear available (issue tracking only); GitHub/Cloudflare/Supabase MCP not available in current session; checked: 2026-11-19

## 5. Quality Gates

| Gate | Where | Required? | Catches |
|------|-------|-----------|---------|
| lint + typecheck (`lint`, `astro check`) | local + CI | required (wired) | syntactic / type drift |
| build | CI | required (wired) | broken production build |
| auth smoke (`npm run smoke`) | CI (separate job, local Supabase) | required (wired) | broken sign-up/sign-in/protected-page flow |
| unit (`npm test`) | local + CI (`ci` job, before build) | required (wired) | rule-logic regressions |
| DB integration (`npm run test:db`) | local + CI (`integration` job, local Supabase stack) | required (wired) | placement, close, promotion, RLS regressions |
| e2e on critical flow | local + CI (`integration` job, after `test:db`; Playwright report uploaded on failure) | required (wired; specs `seed.spec.ts`, `training-close.spec.ts`) | broken sign-up → confirm path |
| gate wiring review | GitHub branch protection on `main` | required (wired: `ci`, `smoke`, `integration`) | gates silently dropped from CI |
| post-edit hook | local (agent loop) | optional (wired, PR #36: lint per edit, lint + typecheck at end of turn) | regressions at edit time |

## 6. Cookbook Patterns

How to add new tests in this project. Each sub-section is filled in once
the relevant rollout phase ships; before that, the sub-section reads
"TBD — see §3 Phase N."

### 6.1 Adding a unit test

- **Where**: co-located next to the module, `src/lib/<module>.test.ts`. Vitest picks up `src/**/*.test.ts`.
- **Imports**: explicit `import { describe, expect, it } from "vitest"` (no globals); use the `@/` alias like the source.
- **Reference test**: `src/lib/teams.test.ts` (invariants over a table of hand-built rosters via `describe.each`); for a plain helper see `src/lib/signups.test.ts`.
- **Run**: `npm test` (all) or `npx vitest run src/lib/teams.test.ts` (one file).
- **Rules**: assert invariants, not one fixed output; compute expected values independently of the code under test; never re-derive a rule inside the test. After writing a test, break the code once and confirm it goes red.
- **SQL-only rules** (placement under concurrency, close, promotion, lockout, RLS) do not belong here: they are integration tests (§6.2). Constants mirrored in TS are guarded by `src/lib/sql-constants.test.ts`.
- **Scope limit**: files that import `@/lib/supabase` (and so `astro:env/server`) are not unit-testable without a stub; keep new rule logic in pure modules like `teams.ts`.

### 6.2 Adding an integration test

- **Where**: `tests/db/<rule>.test.ts`, shared plumbing in `tests/db/helpers.ts`. Config `vitest.db.config.ts`; run `npm run test:db` (all) or `npm run test:db -- lockout` (one file). Needs `npm run db:start`; it fails loudly if the stack is down.
- **Reference tests**: `tests/db/close-training.test.ts` (rule table with `it.each`), `tests/db/lockout.test.ts` (a built history of past trainings), `tests/db/placement-race.test.ts` (committed concurrency).
- **Pattern**: `inRollback(async (db) => { ... })` runs one test in a transaction that is always rolled back; `createPlayers` / `createOrganizer` / `createTraining` seed through `auth.users` and the real triggers; `signUp` / `withdraw` act as a user through `asUser` (role `authenticated` + JWT subject), `asAnon` as a visitor; `attempt()` wraps an expected database error in a savepoint so the transaction survives. Expected values come from the PRD rule and the data the test builds, never from reading the SQL.
- **Time**: `now()` is frozen inside a transaction and a training cannot be created in the past, so `shiftTraining(db, training, minutes)` moves a training's whole clock (start, close time, sign-up and withdrawal stamps). It relaxes triggers with `session_replication_role = replica` and MUST switch back to `origin` (the helper does; do the same in any ad-hoc edit) or the triggers under test stop firing. Sign-ups and early withdrawals go BEFORE the shift, late withdrawals after.
- **Committing tests**: only races need real concurrency, on separate connections. Give the rows a title or e-mail prefix (`E2E DB `, `e2e-db-`), sweep at start and end with `sweepTestData`, and assert the row counts equal the baseline. Do not call `close_due_trainings()` in a committing test: it touches every due training in the database (use `confirmedTraining`).
- **Add a case**: copy the nearest test, build the state with the helpers, assert the outcome and the data. Then break the SQL once locally (`create or replace function` / `alter policy` from the migration text), confirm the matching case turns red, and restore the definition.

### 6.3 Adding an e2e test

- **Where**: `tests/e2e/<feature>.spec.ts`, one test per risk; helpers in `tests/e2e/helpers.ts` (`signIn`, `waitForHydration`, `requireEnv`). Config and run commands: `playwright.config.ts`, `context/foundation/test-stack.md` `## E2E`.
- **Reference test**: `tests/e2e/seed.spec.ts` (risk #1). Tests start signed in through the `setup` project (`E2E_USERNAME` / `E2E_PASSWORD` in `.env`); the organizer acts in its own context (`E2E_ORGANIZER_*`, the local account from `supabase/seed.sql`) and creates the training the test needs under a unique title.
- **Run**: `npx playwright test tests/e2e/seed.spec.ts` (one) or `npx playwright test` (all). Needs local Supabase (`npm run db:start`). Start from a cold server: nothing listening on the port, so `webServer` builds the current code.
- **Rules**: role-based locators (UI is Polish by default), wait for state never time, own data per test with a unique token, cleanup in `finally` and asserted. After writing a test, break the production behavior once and confirm it goes red (done for #2 by lowering the threshold in `close_due_trainings()`).
- **Real clock**: `training-close.spec.ts` waits ~3 min for the 3-hour boundary; the local preview does not run the cron, so the test calls `close_due_trainings()` through REST as the worker does. That RPC finalizes every due open training in the local DB.
- **Scope limit**: placement concurrency, the 9/10/12 threshold matrix and RLS stay in integration (§6.2); the "confirmed" path needs ten players and is not driven in the browser.

### 6.4 Adding a test for a new API endpoint

- **Organizer endpoint or page**: add one row to the `ORGANIZER_GATED` table at the top of `scripts/smoke.mjs` (label, path, method). It generates an anonymous step (302 to sign-in for pages, 401 for APIs) and a signed-in player step (403). A dummy training id is enough: the middleware answers before any lookup.
- **Player endpoint**: add an anonymous-401 step next to `signup api rejects anonymous user`.
- Run: start local Supabase and the preview server, then `BASE_URL=http://localhost:4321 npm run smoke` (load `.env` for the RLS steps). Proven red by removing `/api/organizer` from `ORGANIZER_ROUTES` in `src/middleware.ts` (14 steps failed).
- Data protection stays in integration (§6.5); smoke only proves the gate.

### 6.5 Adding a test for a new table with organizer-only writes

- Add the table to the `TABLES` matrix in `tests/db/rls.test.ts` (an insert and an update statement, plus a delete if granted): it then asserts that a player, another player and a visitor read nothing and write nothing, that the rows are unchanged afterwards, and that an organizer can write. Compare returned data, not only status codes. Also enforce `public.is_organizer()` in the policies (see CLAUDE.md).

### 6.6 Per-rollout-phase notes

(Optional. After each phase lands, `/10x-implement` appends a 2–3 line note here.)

- **Phase 1 (runner and pure rule logic, 2026-11-19)**: Vitest 5.1.1 added, 76 unit tests over team generation, roster helpers and SQL-mirrored constants. The no-show lockout is SQL-only, so its window/threshold edges moved to Phase 2. The CI `unit` gate is wired.

- **Phase 3, e2e part (2026-11-19, PR #37)**: Playwright 1.65.1 added with `seed.spec.ts` (risk #1: sign-up places the player on the main list at rank 1, survives reload, withdraw cleans up) and `training-close.spec.ts` (risk #2 browser-visible facet: window closes at starts_at - 3h, one sign-up ends cancelled; verified red by lowering the confirm threshold). Smoke organizer gating (#6) followed in a later change (`ORGANIZER_GATED` in `scripts/smoke.mjs`, see §6.4); the e2e "confirmed" path stays in integration by decision. E2E runs in CI since Phase 4.

- **Phase 2 (database integration, 2026-11-19)**: Vitest + `pg` (`vitest.db.config.ts`, `npm run test:db`), 77 tests in `tests/db/`: placement and the last-slot race (#1), close decision (#2), promotion and team slot (#4), no-show lockout (#3), RLS matrix (#6). Each protected rule was proven red by one deliberate local break. Findings: `player_ratings` no longer exists (dropped by a later migration), and the trigger functions `promote_after_withdrawal` / `inherit_team_slot_after_withdrawal` keep Supabase's default execute grant to `anon`/`authenticated`; a client still cannot call them (Postgres refuses trigger functions outside a trigger, 0A000). Runs in CI since Phase 4.

## 7. What We Deliberately Don't Test

- **Kitchen-sink / `/dev` pages** — internal developer surface, not user-facing. Re-evaluate if they ship to users. (Source: interview Q5.)
- **PL/EN translations** — the organizer reviews them manually; test budget is not worth it. Re-evaluate if a third language or translated server-side messages carrying business meaning are added. (Source: interview Q5.)
- **UI snapshots and `src/components/ui` primitives** — churn-heavy, low signal for the listed risks. (Source: cost × signal; hot-spot churn in `src/components/ui`.)

## 8. Freshness Ledger

- Strategy (§1–§5) last reviewed: 2026-11-19 (§3 Phase 3, §4 e2e row, §5 e2e/hook gates and §6.3 updated by hand after PR #37; §3 Phase 2, §4 DB row, §5 DB gate, §6.2, §6.5 and §6.6 updated after the database-integration change)
- Stack versions last verified: 2026-11-19 (Vitest 5.1.1, Playwright 1.65.1, pg 8.23.1)
- AI-native tool references last verified: n/a (none recommended)

Refresh (`/10x-test-plan --refresh`) when:

- a new top-3 risk surfaces from the roadmap or archive,
- a recommended tool's `checked:` date is older than three months,
- the project's tech stack changes (new framework, new test runner),
- §7 negative-space no longer matches what the team believes.
