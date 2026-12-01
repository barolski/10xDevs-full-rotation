---
project: FullRotation
researched_at: 2026-09-18
recommended_platform: Cloudflare Workers
runner_up: Netlify
context_type: mvp
tech_stack:
  language: JavaScript/TypeScript
  framework: Astro v7 (output: "server")
  runtime: Cloudflare Workers (workerd)
---

## Recommendation

**Deploy on Cloudflare Workers.**

The project is already scaffolded with the `@astrojs/cloudflare` adapter and `wrangler.jsonc` — Cloudflare Workers is a zero-migration choice that scores 5/5 on the agent-friendly criteria (CLI-first via `wrangler`, fully managed/serverless, markdown/`llms.txt` docs, deterministic `wrangler deploy`, and a GA MCP server). It's also the only shortlisted platform whose free tier natively satisfies the project's one concrete infrastructure requirement — a scheduled job (Cron Triggers, GA, 1-minute minimum interval, available on the Free plan) to auto-close training sign-ups per FR-013. The developer interview ruled out a hard filter on persistent connections (the "background worker" requirement is a scheduled check-and-act job, not a WebSocket/long-lived connection), showed no cost/DX preference either way, no existing platform familiarity, and single-region traffic — none of which push away from the incumbent choice.

## Platform Comparison

| Platform | CLI-first | Managed/Serverless | Agent-readable docs | Stable deploy API | MCP / Integration | Total |
|---|---|---|---|---|---|---|
| **Cloudflare Workers** | Pass | Pass | Pass | Pass | Pass | 5 Pass |
| Netlify | Partial | Pass | Pass | Pass | Pass | 4 Pass, 1 Partial |
| Railway | Partial | Pass | Pass | Pass | Pass | 4 Pass, 1 Partial |
| Render | Partial | Pass | Pass | Pass | Pass | 4 Pass, 1 Partial |
| Vercel | Pass | Pass | Pass | Pass | Partial | 4 Pass, 1 Partial |
| Fly.io | Partial | Pass | Pass | Pass | Partial | 3 Pass, 2 Partial |

**Scoring notes:**
- **Cloudflare Workers** — `wrangler deploy` / `wrangler rollback` / `wrangler tail` cover the full operational loop from a terminal; `llms.txt` + per-product `llms-full.txt` are GA; Cron Triggers are GA and free-tier-available at 1-minute granularity; `cloudflare/mcp-server-cloudflare` is GA.
- **Netlify** — CLI (`netlify deploy`) handles deploy/logs, but rollback is UI/API-only (no CLI subcommand) — Partial on CLI-first. Scheduled Functions are GA on the free plan (1-min granularity, 30s timeout). Official Netlify MCP Server is live and listed in Anthropic's connector directory.
- **Railway** — Same CLI-rollback gap as Netlify (dashboard-only). Native Cron Jobs (GA, 5-min minimum interval) require a dedicated service separate from the web service. Official remote MCP server (`mcp.railway.com`) is GA.
- **Render** — Same CLI-rollback gap. Cron Jobs are GA with flexible intervals. MCP server GA since August 2025 with 20+ tools. Free-tier web services cold-start after 15 minutes idle (~1 min wake), which conflicts with the PRD's "confirmation within ~1 second" NFR unless the paid Starter tier is used.
- **Vercel** — Full CLI coverage including `vercel rollback`. Cron Jobs are GA but the **free Hobby tier caps cron at once per day** — well short of the "every few minutes to hourly" sign-up-close requirement; sub-daily cron needs the Pro plan ($20/mo). Vercel MCP is public beta. Hobby plan is also licensed for non-commercial use only.
- **Fly.io** — No dedicated CLI rollback subcommand (redeploy-a-prior-image workaround). Requires a Dockerfile — explicitly out of this project's scope and a rewrite away from the current adapter. No native fine-grained cron (coarse `--schedule` at best, or an in-container cron daemon). Free allowances were removed in 2024. MCP support is explicitly marked experimental.

### Shortlisted Platforms

#### 1. Cloudflare Workers (Recommended)

Wins on every criterion and, uniquely among the shortlist, requires **no adapter change** — the project already ships `@astrojs/cloudflare` and `wrangler.jsonc`. Cron Triggers are GA and free, matching the sign-up-close requirement exactly. The main cost is a real but bounded implementation task: wiring a `scheduled()` export alongside the adapter's default `fetch` handler.

#### 2. Netlify

Strong runner-up: free-tier Scheduled Functions (GA, 1-minute granularity) satisfy the cron requirement without any paid tier, and Netlify ships an official MCP server. The cost is a full adapter migration (`@astrojs/cloudflare` → `@astrojs/netlify`) and losing CLI-native rollback.

#### 3. Railway

Native cron (GA) and an official MCP server make it operationally solid, but it carries a real ~$5-10/month floor (no meaningful free tier) and needs both an adapter rewrite (`@astrojs/node`) and a dedicated second service just to run the cron job — more moving pieces than Cloudflare or Netlify for the same outcome.

## Anti-Bias Cross-Check: Cloudflare Workers

### Devil's Advocate — Weaknesses

1. Astro's `@astrojs/cloudflare` adapter builds a `fetch`-only Worker by default. Wiring the `scheduled` handler for Cron Triggers requires manually augmenting the Worker entrypoint — a real implementation task, not a `wrangler.jsonc` checkbox — and nothing catches a silently-missing export at deploy time.
2. The Supabase JS client needs `nodejs_compat` enabled or it fails outright; polyfill gaps in `workerd` can surface as cryptic, non-standard runtime errors rather than familiar Node stack traces, on a tight 5-week solo timeline.
3. `tech-stack.md`'s own hint (`deployment_target: cloudflare-pages`) is already stale — the adapter dropped Pages support entirely as of Astro 6/7. Any project notes, scripts, or mental model still phrased around "Pages" point at a deploy path that no longer exists.
4. CPU-time-based limits (10ms per invocation on the free tier) mean a slow Supabase round-trip inside the scheduled handler could hit ceilings as roster/session data grows past MVP scale — not a blocker today, but worth monitoring.
5. `Astro.locals.runtime` was removed in adapter v13 — AI-generated code (including from coding agents) trained on older Cloudflare-adapter patterns may suggest deprecated APIs that need to be caught in review.

### Pre-Mortem — How This Could Fail

The team deployed FullRotation on Cloudflare Workers for their MVP. Six months later, the decision turned out to be a complete disaster. The scheduled Worker that auto-closes sign-ups three hours before each training silently stopped firing after a routine `wrangler.jsonc` edit dropped the `scheduled` export from the entrypoint — nothing in the deploy pipeline caught it, since `wrangler deploy` succeeded and the `fetch` handler kept serving pages normally. For three weeks sign-ups never closed automatically, and the organizer had to manually flip training status by hand, defeating the entire point of the automation. Separately, the solo developer, working from stale internal notes still referencing "Cloudflare Pages," burned an evening mid-timeline chasing a deploy command that silently no-oped against the wrong project type. And when the Supabase client started throwing opaque `fetch failed` errors under `nodejs_compat`, there was no clear escalation path — scattered Discord threads, not searchable docs — costing another day of the five-week budget.

### Unknown Unknowns

- Cron Triggers "configured" in `wrangler.jsonc` don't mean the job runs — the `scheduled()` handler code itself is a separate, undocumented-by-Astro integration step that has to be added to the Worker entrypoint.
- Cloudflare quietly migrated Astro's deploy target from Pages to Workers between adapter versions; most existing "Astro + Cloudflare" tutorials online still teach the now-unsupported Pages path.
- `nodejs_compat` polyfills aren't 100% Node-API-complete — a Supabase code path (a specific auth flow, a streaming response) could hit an unpolyfilled API only once exercised in production, not during local `wrangler dev`.
- Workers bill *active* CPU time only, not wall-clock I/O wait on the Supabase round-trip — favorable, but a genuinely different cost model than "per-request" platforms, easy to misread on the first bill.
- No persistent filesystem or in-memory state across requests/instances — a naive in-memory cache or rate-limiter that appears to work in single-instance `wrangler dev` silently stops behaving correctly once deployed across multiple Worker instances.

**Decision**: proceeded with Cloudflare Workers, risks absorbed into the risk register below.

## Operational Story

- **Preview deploys**: Cloudflare Workers Builds can produce preview deployments per branch/PR through the GitHub integration; no Cloudflare Access gating is configured by default, so a preview URL is reachable by anyone with the link — add Access if preview content becomes sensitive.
- **Secrets**: `SUPABASE_URL` / `SUPABASE_KEY` and any other server secrets are set via `wrangler secret put <NAME>` (stored encrypted in Cloudflare's secret store, not in `wrangler.jsonc`); non-secret config lives in `wrangler.jsonc`'s `vars` block. Locally, the same names go in `.dev.vars` (workerd runtime) and `.env` (Node tooling), per the existing project convention. Only account members with Workers edit access can read/rotate secrets via `wrangler` or the dashboard.
- **Rollback**: `wrangler rollback [deployment-id]` reverts to a prior deployment instantly (or list history first with `wrangler deployments list`). Caveat: this rolls back the Worker code only — any Supabase schema migration tied to the rolled-back code does not revert automatically and must be handled separately.
- **Approval**: routine deploys (`wrangler deploy`) and log tailing (`wrangler tail`) can run unattended as part of the existing GitHub Actions auto-deploy-on-merge flow. Rotating the Supabase service-role key, deleting the Worker/project, or changing billing tier are human-only, panel-by-hand actions.
- **Logs**: `wrangler tail` streams live production logs from the terminal; `wrangler deployments list` plus the Cloudflare dashboard cover deploy history. No MCP server is required for this MVP's log-reading needs — CLI is sufficient.

## Risk Register

| Risk | Source | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| `scheduled()` handler silently missing or broken, so the sign-up-close job stops firing with no deploy-time error | Pre-mortem | M | H | Add a lightweight scheduled smoke check (e.g., a log line or Supabase heartbeat row written on every `scheduled()` run) and verify it in Cloudflare's dashboard/logs after any `wrangler.jsonc` or Worker-entry change |
| Stale "Cloudflare Pages" references in project docs/notes lead to wasted time chasing an unsupported deploy path | Devil's advocate | M | M | Update any remaining internal references from "Pages" to "Workers" terminology; confirm `wrangler.jsonc` (not a Pages project) is the sole deploy config source |
| `nodejs_compat` gap causes an opaque Supabase client failure in a code path not exercised locally | Unknown unknowns | L | M | Pin `compatibility_date` to a recent value, smoke-test the Supabase auth flow specifically (not just basic queries) against the deployed Worker before relying on it |
| CPU-time limits on the free-tier scheduled handler get hit as roster data grows | Devil's advocate | L | L | Monitor Worker CPU-time metrics in the dashboard; upgrade to the $5/mo paid plan (30s–15min CPU window) if the free 10ms ceiling is approached |
| Naive in-memory caching/rate-limiting assumed to persist across requests silently fails once deployed across multiple Worker instances | Unknown unknowns | L | M | Avoid in-memory state for anything correctness-sensitive (sign-up counts, lockout windows); keep that logic in Supabase, which is already the source of truth |
| Rolling back a bad Worker deploy does not revert an accompanying Supabase migration, leaving code and schema out of sync | Research finding | L | M | Keep Supabase migrations backward-compatible for at least one deploy cycle, and document any migration alongside its corresponding Worker deploy in commit messages |

## Getting Started

1. Confirm the adapter and config already match the Workers path (not the deprecated Pages path): `@astrojs/cloudflare` in `package.json`, `wrangler.jsonc` present at the repo root — both already exist in this project, so no adapter swap is needed.
2. Add `"compatibility_flags": ["nodejs_compat"]` (with a `compatibility_date` of 2024-09-23 or later) to `wrangler.jsonc` if not already set, so the Supabase JS client's Node-ish dependencies resolve correctly under `workerd`.
3. Set real secrets for the Cloudflare environment: `wrangler secret put SUPABASE_URL` and `wrangler secret put SUPABASE_KEY` (mirrors the existing `.dev.vars`/`.env` local setup called out in `CLAUDE.md`).
4. Add a `"triggers": { "crons": ["*/15 * * * *"] }` block to `wrangler.jsonc` and implement a `scheduled(controller, env, ctx)` export in the Worker entrypoint (alongside the adapter's default `fetch` export) that queries Supabase for trainings within the 3-hour close window and applies FR-013/FR-014/FR-015's confirm/cancel logic.
5. Deploy with `wrangler deploy`, then verify the cron job actually fires with `wrangler tail` during the next scheduled interval before trusting it in production.

## Out of Scope

The following were not evaluated in this research:
- Docker image configuration
- CI/CD pipeline setup
- Production-scale architecture (multi-region, HA, DR)
