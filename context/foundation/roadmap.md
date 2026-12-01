---
project: "FullRotation"
version: 1
status: draft
created: 2026-09-22
updated: 2026-10-05
prd_version: 1
main_goal: speed
top_blocker: capacity
milestone_id: first-working-training-cycle
milestone_seq: 1
milestone_status: open
---

# Roadmap: FullRotation

> Derived from `context/foundation/prd.md` (v1) + auto-researched codebase baseline.
> Edit-in-place; archive when superseded.
> Slices below are listed in dependency order. The "At a glance" table is the index.

## Milestone

**M-1: First working training cycle** — Status: open

- **Intent:** Ship the full sign-up-to-teams rule set end-to-end so a weekly volleyball session can run through the app instead of a WhatsApp thread — public sign-up link, automatic confirm/cancel, balanced team generation, and attendance-driven lockout — matching the full-scope 5-week MVP the organizer already committed to (not a reduced slice).
- **Source materials:** `context/foundation/prd.md` (v1)
- **Done when:** every F-NN and S-NN below is `done`, and the PRD's Primary Success Criteria (organizer decides confirm/cancel from an app screen, and teams generate in under a minute with no manual fixes) hold for 4 consecutive real trainings.

## Vision recap

The organizer runs a weekly ~20-person volleyball session coordinated today over a WhatsApp thread: sign-ups get lost, no-shows carry no consequence, and splitting attendees into two fair teams takes ~10 minutes on-site and is usually uneven anyway. The insight driving this roadmap: a no-show penalty that looks back over 8 sessions needs a persistent player identity a chat thread can't give — which is why every FR in this PRD routes through real accounts, not names typed into a thread.

## North star

**S-03: Sign-ups auto-close and the training is confirmed or cancelled** — this is the smallest end-to-end slice that proves the app's core hypothesis: the organizer can stop counting chat reactions and instead read a confirm/cancel decision off a screen.

> "North star" here means the smallest end-to-end flow whose successful delivery proves the product's core hypothesis. It's placed as early as its prerequisites allow (position 3 in the slice sequence — training creation and sign-up must exist first) because every other slice only matters once this one works.

## At a glance

| ID   | Change ID                        | Outcome (user can …)                                              | Prerequisites | PRD refs                          | Status   |
| ---- | --------------------------------- | ------------------------------------------------------------------- | -------------- | ---------------------------------- | -------- |
| F-01 | migrations-tooling                 | (foundation) Supabase migrations workflow established                | —              | FR-004, FR-007, FR-013             | done |
| F-02 | organizer-role-authorization       | (foundation) organizer accounts are distinguishable and gated        | F-01           | FR-005, Access Control              | done |
| S-01 | create-training-and-share-link     | Organizer creates a training and gets a public sign-up link          | F-01, F-02      | FR-004, FR-005                      | done |
| S-02 | player-signup-and-withdraw         | Player signs up via the link, sees main/waitlist placement, withdraws before close | done | Archived 2026-09-27 | done |
| S-03 | auto-confirm-or-cancel-training    | Sign-ups auto-close and the training is confirmed or cancelled       | done | Archived 2026-09-29 | done |
| S-04 | waitlist-auto-promotion            | Waitlisted player is promoted after a post-confirmation withdrawal   | done | Archived 2026-09-30 | done |
| S-05 | player-positions-and-ratings       | Player sets profile positions; organizer sets per-player ratings     | done | Archived 2026-09-30 | done |
| S-06 | generate-balanced-teams            | Organizer generates two balanced teams from the confirmed roster     | done | Archived 2026-10-05 | done |
| S-07 | mark-attendance-and-lockout        | Organizer marks attendance; no-show lockout is enforced with a reason | done | Archived 2026-10-05 | done |
| S-08 | full-roster-status-view            | Organizer sees full roster status (main / waitlist / no-response / blocked) | done | Archived 2026-10-05 | done |

## Streams

Navigation aid — groups items that share a Prerequisites chain. Canonical ordering still lives in the dependency graph below; this table is the proposed reading order across parallel tracks.

| Stream | Theme                          | Chain                                                   | Note                                                                 |
| ------ | ------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| A      | Core sign-up & confirm loop     | `F-01` → `F-02` → `S-01` → `S-02` → `S-03` → `S-04`       | The must-have path to the north star; `speed` bias sequences this first. |
| B      | Attendance & lockout            | `S-07` → `S-08`                                          | Joins Stream A at `S-03` (needs a confirmed training to mark attendance against). |
| C      | Team-balance data & generation  | `S-05` → `S-06`                                          | `S-05` joins Stream A at `F-02`; `S-06` also needs `S-03`'s confirmed roster. |

## Baseline

What's already in place in the codebase as of `2026-09-22` (auto-researched via parallel codebase probes + user-confirmed). Foundations below assume these are present and do NOT re-scaffold them.

- **Frontend:** partial — Astro v7 + React 19 islands + shadcn/ui scaffold is wired (`astro.config.mjs`, `components.json`), but only auth/starter pages exist (`src/pages/index.astro`, `src/pages/auth/{signin,signup,confirm-email}.astro`, `src/pages/dashboard.astro` placeholder). No training/roster/team UI exists.
- **Backend / API:** partial — only auth endpoints exist (`src/pages/api/auth/{signin,signup,signout}.ts`); `src/worker.ts` has a heartbeat-only `scheduled()` stub with a `TODO(FR-013/014/015)` marker. No domain routes or business logic under `src/lib/` beyond the Supabase client wrapper.
- **Data:** absent — no `supabase/migrations/` directory, no domain tables (trainings, sign_ups, attendance, positions, ratings, teams). Bare starter `supabase/config.toml` only.
- **Auth:** partial — Supabase Auth is wired (`src/middleware.ts` sets `context.locals.user`, gates `PROTECTED_ROUTES = ["/dashboard"]`); sign-up captures only email+password, no profile fields (name/positions) and no organizer/player role concept anywhere.
- **Deploy / infra:** present — Cloudflare Workers deployed to production (`full-rotation.brolnik1.workers.dev` per `context/deployment/deploy-plan.md`), CI/CD via GitHub Actions auto-deploy-on-merge, `scheduled()` cron trigger confirmed firing every 15 minutes.
- **Observability:** absent — no logging/error-tracking library; only one ad-hoc `console.log` heartbeat in `src/worker.ts`.

## Foundations

### F-01: Migrations tooling established

- **Outcome:** (foundation) `supabase/migrations/` exists with a working local/CI migration workflow — no domain tables yet, just the repeatable path to add them.
- **Change ID:** migrations-tooling
- **PRD refs:** FR-004, FR-007, FR-013 (every one of these implies persisted training/sign-up state that doesn't exist today)
- **Unlocks:** S-01, S-02, S-03, S-05, S-06, S-07 — every slice that needs a new table or column
- **Prerequisites:** —
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Every domain table this roadmap needs depends on this being in place first; skipping straight to hand-written SQL would work once but breaks the moment schema needs to change mid-timeline — cheap to set up now, expensive to retrofit under a hard deadline.
- **Status:** done

### F-02: Organizer role & authorization

- **Outcome:** (foundation) accounts can be marked as `organizer`, and organizer-only actions (create training, mark attendance, set ratings, generate teams) check that flag server-side.
- **Change ID:** organizer-role-authorization
- **PRD refs:** FR-005, Access Control (table)
- **Unlocks:** S-01, S-05, S-06, S-07 — every organizer-gated capability
- **Prerequisites:** F-01
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** A single role flag, not a full permissions system, keeps this minimal; PRD's own Socratic resolution on FR-005 accepts last-write-wins between co-organizers, so no conflict-resolution logic belongs here — provisioning organizer accounts is explicitly out of scope per PRD Access Control, so this can stay a manually-set flag rather than a self-service flow.
- **Status:** done

## Slices

### S-01: Organizer creates a training and gets a public sign-up link

- **Outcome:** organizer can create a training and receive a public, unauthenticated-reachable sign-up link for it.
- **Change ID:** create-training-and-share-link
- **PRD refs:** FR-004, FR-005
- **Prerequisites:** F-01, F-02
- **Parallel with:** S-05
- **Blockers:** —
- **Unknowns:** —
- **Risk:** First domain-visible capability; low risk on its own, but it's the base every later slice's data traces back to — validates the migrations + role foundations end-to-end before the higher-stakes sign-up logic lands on top.
- **Status:** done

### S-02: Player signs up for a training via the public link

- **Outcome:** player creates an account/logs in (if needed) as a prior step, signs up via the link, lands on the main list or waitlist and sees which one, and can withdraw before sign-ups close.
- **Change ID:** player-signup-and-withdraw
- **PRD refs:** FR-001, FR-002, FR-006, FR-007, FR-008, FR-012, US-01
- **Prerequisites:** S-01, F-01
- **Parallel with:** S-05
- **Blockers:** —
- **Unknowns:**
  - Decided in S-01 planning (2026-09-26): trainings can run in parallel (e.g. basic and intermediate groups at the same hour), and a player may not hold sign-ups for two trainings with the same start time, while trainings at different times are fine. Resolved by user 2026-09-27: "same start time" means an **overlap window of 120 minutes** — a player may not hold an active sign-up for two trainings whose `starts_at` are less than 120 min apart.
- **Risk:** Sign-up correctness (order, 12-slot cutoff, waitlist assignment) is the input every downstream rule (confirm/cancel, promotion, lockout) reads from — bugs here compound everywhere else, so it's sequenced immediately after training creation, before anything else. FR-001/FR-002 (account creation/login) are already satisfied by the existing auth scaffold — no new work there, just the prior-step wiring FR-006 requires.
- **Status:** done

### S-03: Sign-ups auto-close and the training is confirmed or cancelled

- **Outcome:** at 3 hours before start, sign-ups close automatically and the training is marked confirmed (≥10 on the main list) or cancelled (<10), visible to the organizer on a screen.
- **Change ID:** auto-confirm-or-cancel-training
- **PRD refs:** FR-013, FR-014, FR-015, US-02
- **Prerequisites:** S-02
- **Parallel with:** S-05
- **Blockers:** —
- **Unknowns:** —
- **Constraint from S-01:** the `trainings` guard trigger fires on `UPDATE OF title, starts_at, location, note`; the close/confirm/cancel logic must write only its own status columns so it isn't rejected as an edit after sign-ups closed. A column in the SET list fires the trigger even when its value is unchanged, so an upsert or full-row PATCH that echoes back `title` also fails after close. `updated_at` is bumped only by that trigger, so status-only updates leave it unchanged; add a separate timestamp or trigger if S-03 needs one (S-01 impl-review F4).
- **Risk:** This is the north star — the Vision's core hypothesis ("decide from an app screen, not by counting chat reactions") lives or dies here. Sequenced as early as its two prerequisite slices allow, per the speed-first bias. The infra piece (cron trigger) already exists in production as a heartbeat stub — this slice replaces the stub's `TODO(FR-013/014/015)` with real logic, it doesn't stand up new infrastructure.
- **Status:** done

### S-04: Waitlisted player is promoted after a post-confirmation withdrawal

- **Outcome:** when a main-list player withdraws after confirmation, the first waitlisted player is automatically promoted to the main list.
- **Change ID:** waitlist-auto-promotion
- **PRD refs:** FR-016
- **Prerequisites:** S-03
- **Parallel with:** S-06, S-07
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Small, isolated rule — deferring it risks a stale waitlist sitting unpromoted after a late withdrawal, but it doesn't block anything downstream, so it's safe to sequence right after the north star rather than earlier.
- **Status:** done

### S-05: Player sets profile positions; organizer sets per-player ratings

- **Outcome:** player can set/edit their primary and secondary position on their profile; organizer can set a rating for each player.
- **Change ID:** player-positions-and-ratings
- **PRD refs:** FR-003, FR-017, Access Control (table)
- **Prerequisites:** F-02
- **Parallel with:** S-01, S-02, S-03
- **Blockers:** —
- **Unknowns:** —
- **Inherited from S-02 (2026-09-27):** the schema already exists — `public.profiles` carries `first_name`, `last_name`, `primary_position`, `secondary_position` (enum `public.player_position`) and `public.player_ratings` holds an organizer-only `numeric(3,1)` rating. Two decisions come with it: the UPDATE grant already covers the position/name columns nothing validates yet, and a secondary position with no primary is accepted. See `context/changes/player-signup-and-withdraw/follow-ups/review-fixes.md`.
- **Risk:** Positions and ratings are input data only team generation (S-06) reads — no other slice needs them — so per progressive disclosure this is introduced right before S-06, not earlier, despite having no hard dependency on the sign-up chain itself.
- **Status:** done

### S-06: Organizer generates balanced teams

- **Outcome:** organizer generates two teams from the confirmed roster, balanced on size (±1) and rating-sum (within a threshold), each with a real or substitute setter; generation refuses with a stated reason if the threshold can't be met, and repairs in place (no full regeneration) on a post-generation withdrawal.
- **Change ID:** generate-balanced-teams
- **PRD refs:** FR-017, FR-018, FR-019, FR-020
- **Prerequisites:** S-03, S-05
- **Parallel with:** S-04, S-07
- **Blockers:** —
- **Unknowns:**
  - FR-017 says teams are generated "from the confirmed/present roster" without disambiguating whether that means the pre-training confirmed main list or the post-attendance "present" list. Owner: user. Block: no — sequenced assuming the confirmed main list is sufficient input; revisit if that read is wrong (see Open Roadmap Questions).
- **Risk:** This is the Secondary Success Criterion's direct enabler ("teams generated in under a minute... in at least 3 of 4 trainings") — sequenced after S-03 and S-05 since it needs both a confirmed roster and rating/position data to exist first.
- **Status:** done

### S-07: Organizer marks attendance; no-show lockout is enforced

- **Outcome:** organizer marks attendance after a training; a player who no-shows twice within the trailing 8 completed trainings is blocked from the next sign-up and sees the reason; a late withdrawal counts the same as a no-show, an early one is free, and the counter resets after one sat-out training.
- **Change ID:** mark-attendance-and-lockout
- **PRD refs:** FR-009, FR-010, FR-021, FR-022, FR-023, FR-024, US-01
- **Prerequisites:** S-03, F-02
- **Parallel with:** S-04, S-06
- **Blockers:** —
- **Unknowns:**
  - With parallel trainings allowed since S-01 (2026-09-26), "the trailing 8 completed trainings" and "the next training" in FR-009/FR-022 are ambiguous. Do they count all trainings in the group, or only the ones the player could have attended? Is the block lifted after one sat-out training at any time, or per level group? Owner: user. Block: no — decide during `/10x-plan mark-attendance-and-lockout`.
- **Risk:** Attendance marking is a manual step the organizer must do after every single training or the entire 8-training lockout window has nothing to count against — this is already called out as a PRD Guardrail, not just a slice-level risk. Kept as one slice rather than split, since marking and the lockout it drives are one causal rule in the PRD's own Business Logic section.
- **Status:** done

### S-08: Organizer sees full roster status

- **Outcome:** organizer sees, for any training, the full breakdown — main list, waitlist, no-response, and blocked — on one screen.
- **Change ID:** full-roster-status-view
- **PRD refs:** FR-011
- **Prerequisites:** S-02, S-07
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Purely a read/visibility slice — depends on sign-up data (S-02) and the lockout concept (S-07) already existing, so it's correctly last; nothing else in this milestone depends on it.
- **Status:** done

## Backlog Handoff

| Roadmap ID | Change ID                     | Suggested issue title                                             | Ready for `/10x-plan` | Notes                                             |
| ---------- | ------------------------------ | --------------------------------------------------------------------- | ---------------------- | --------------------------------------------------- |
| F-01       | migrations-tooling              | Set up Supabase migrations workflow                                    | done                     | Archived 2026-09-26                                  |
| F-02       | organizer-role-authorization    | Add organizer role flag + server-side authorization check              | done                     | Archived 2026-09-26                                     |
| S-01       | create-training-and-share-link  | Organizer: create a training and get a public sign-up link             | done                     | Archived 2026-09-26                               |
| S-02       | player-signup-and-withdraw      | Player: sign up / withdraw via the public link, see placement          | done | Archived 2026-09-27 |
| S-03       | auto-confirm-or-cancel-training | Auto-close sign-ups and confirm/cancel the training (north star)       | done | Archived 2026-09-29 |
| S-04       | waitlist-auto-promotion         | Auto-promote first waitlisted player on post-confirmation withdrawal   | done | Archived 2026-09-30 |
| S-05       | player-positions-and-ratings    | Player positions on profile + organizer-set per-player ratings         | done | Archived 2026-09-30 |
| S-06       | generate-balanced-teams         | Organizer: generate two balanced teams from the confirmed roster       | done | Archived 2026-10-05 |
| S-07       | mark-attendance-and-lockout     | Organizer: mark attendance; enforce the 8-training no-show lockout     | done | Archived 2026-10-05 |
| S-08       | full-roster-status-view         | Organizer: full roster status view (main/waitlist/no-response/blocked) | done | Archived 2026-10-05 |

## Open Roadmap Questions

1. ~~**Does FR-017's "confirmed/present roster" mean the pre-training confirmed main list, or the post-attendance-marked "present" list?** — Owner: user. Block: S-06 (sequencing assumes the confirmed main list is sufficient; revisit if the intent was attendance-gated).~~ **Resolved 2026-10-05 (S-06 planning):** teams generate from the confirmed main list; no attendance-based filtering.
2. ~~**What counts as "the same start time" for the one-sign-up-at-a-time rule?**~~ (added 2026-09-26, S-01 planning) — **Resolved 2026-09-27:** a 120-minute overlap window between `starts_at` values. No longer blocks S-02.
3. **How do the lockout window and "next training" work when trainings run in parallel?** (added 2026-09-26, S-01 planning) — Owner: user. Block: none (S-07 shipped; the lockout counts per player over completed trainings, see the S-07 archive). Not re-decided for parallel groups; the real group runs one training at a time.

## Parked

- **No WhatsApp integration** — Why parked: the event link is pasted into the group chat manually; the app never reads or writes WhatsApp messages (PRD Non-Goals).
- **No automatic rating recalculation after a match** — Why parked: ratings stay a manual organizer input (PRD Non-Goals).
- **No individual stats or match-history** — Why parked: no per-player statistics or history of results (PRD Non-Goals).
- **No payments, fines, or hall-fee settlement** — Why parked: financial handling stays outside the app (PRD Non-Goals).
- **No push/email/SMS notifications** — Why parked: about cancellations or anything else (PRD Non-Goals).
- **No organizer override to lift a lockout** — Why parked: the rule is fully automatic, no manual unblock (PRD Non-Goals).
- **No automatic modification of a player's profile by the system** — Why parked: a substitute-setter assignment is recorded per-training only, never written back to the profile (PRD Non-Goals).
- **No support for multiple training groups, roles beyond organizer/player, or group invitations** — Why parked: players self-register into the single group (PRD Non-Goals).
- **No OAuth login** — Why parked: email + password only (PRD Non-Goals).
- **No mobile app** — Why parked: phone-usable web only (PRD Non-Goals).

## Milestone History

(empty — M-1 stays open: all 10 items are done and shipped; the remaining "Done when" condition is real-world validation over 4 consecutive trainings, which starts after the course submission.)

## Done

- **F-01: (foundation) `supabase/migrations/` exists with a working local/CI migration workflow — no domain tables yet, just the repeatable path to add them.** — Archived 2026-09-26 → `context/archive/2026-09-22-migrations-tooling/`. Lesson: —.
- **F-02: (foundation) accounts can be marked as `organizer`, and organizer-only actions (create training, mark attendance, set ratings, generate teams) check that flag server-side.** — Archived 2026-09-26 → `context/archive/2026-09-25-organizer-role-authorization/`. Lesson: —.
- **S-01: organizer can create a training and receive a public, unauthenticated-reachable sign-up link for it.** — Archived 2026-09-26 → `context/archive/2026-09-26-create-training-and-share-link/`. Lesson: —.
- **S-02: player creates an account/logs in (if needed) as a prior step, signs up via the link, lands on the main list or waitlist and sees which one, and can withdraw before sign-ups close.** — Archived 2026-09-27 → `context/archive/2026-09-27-player-signup-and-withdraw/`. Lesson: —.
- **S-03: at 3 hours before start, sign-ups close automatically and the training is marked confirmed (≥10 on the main list) or cancelled (<10), visible to the organizer on a screen.** — Archived 2026-09-29 → `context/archive/2026-09-29-auto-confirm-or-cancel-training/`. Lesson: —.
- **S-04: when a main-list player withdraws after confirmation, the first waitlisted player is automatically promoted to the main list.** — Archived 2026-09-30 → `context/archive/2026-09-30-waitlist-auto-promotion/`. Lesson: —.
- **S-05: player can set/edit their primary and secondary position on their profile; organizer can set a rating for each player.** — Archived 2026-09-30 → `context/archive/2026-09-30-player-positions-and-ratings/`. Lesson: —.
- **S-06: organizer generates two teams from the confirmed roster, balanced on size (±1) and rating (within a target), each with a real or substitute setter; generation always produces a best-effort split and warns by how much it's over target (FR-020 softened), and repairs in place (no full regeneration) on a post-generation withdrawal.** — Archived 2026-10-05 → `context/archive/2026-10-05-generate-balanced-teams/`. Lesson: —.
- **S-07: organizer marks attendance after a training; a player who no-shows twice within the trailing 8 completed trainings is blocked from the next sign-up and sees the reason; a late withdrawal counts the same as a no-show, an early one is free, and the counter resets after one sat-out training.** — Archived 2026-10-05 → `context/archive/2026-10-05-mark-attendance-and-lockout/`. Lesson: —.
- **S-08: organizer sees, for any training, the full breakdown — main list, waitlist, no-response, and blocked — on one screen.** — Archived 2026-10-05 → `context/archive/2026-10-05-full-roster-status-view/`. Lesson: —.
