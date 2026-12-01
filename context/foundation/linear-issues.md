---
project: "FullRotation"
created: 2026-09-22
updated: 2026-09-22
source: context/foundation/roadmap.md
linear_workspace: "Full Rotation" (https://linear.app/full-rotation)
linear_team: "Full Rotation" (key: FUL)
linear_project: "Full Rotation" (P-FUL-1)
linear_milestone: "M-1: First working training cycle"
---

# Linear Issues — roadmap migration

`context/foundation/roadmap.md`'s Milestone M-1 was migrated into Linear on 2026-09-22 via the `linear-server` MCP tools, alongside the earlier GitHub Issues migration (`context/foundation/github-issues.md`). This doc records the mapping and the format decisions so future migrations (M-2 and beyond) stay consistent, and so anyone reading the roadmap knows where the corresponding tracked work lives in Linear.

## Why a second migration (Linear, on top of GitHub)

The user connected a Linear workspace (`Full Rotation`) after the GitHub Issues migration already existed. Linear was empty (no milestones, no issues, only default labels Bug/Feature/Improvement and default statuses). Rather than treat Linear as a copy of the GitHub issue format, this migration uses Linear's native mechanisms where they're a better fit than what GitHub's issue model allowed.

## Format used (differs from the GitHub migration on purpose)

- **1 Linear Milestone** per roadmap milestone — `M-1: First working training cycle`, no target date (roadmap carries no calendar dates/estimates).
- **1 parent "epic" issue** per roadmap milestone, using Linear's **native sub-issue** relation (not a manual markdown checklist like the GitHub epic issue #12) — the 10 work issues are actual sub-issues of it, so Linear renders the progress bar and child list automatically.
- **1 issue per `F-NN`/`S-NN` roadmap item**, each a sub-issue of the epic — title from the roadmap's `## Backlog Handoff` suggested issue title, prefixed with the roadmap ID (same convention as GitHub). Body carries Outcome, Change ID, PRD refs, Unlocks, Parallel-with, Blockers, Unknowns, Risk, Roadmap status.
- **1 reference issue** for `## Open Roadmap Questions` + `## Parked` — kept separate from the epic (not a sub-issue), same reasoning as GitHub: it isn't work, so it shouldn't look like a checklist item.
- **4 new team labels**: `roadmap` (every migrated issue), `foundation` (F-NN only), `slice` (S-NN only), `north-star` (the one slice that is the milestone's validation slice).
- **Native `blockedBy` / `relatedTo` relations**, wired in a second pass after all issues existed — this is the main structural difference from GitHub, which only recorded Prerequisites/Parallel-with as text (GitHub Issues has no native blocking-relation concept as clean as Linear's). Unlocks was left as text only (it's the inverse of Prerequisites, so the relation graph already implies it).
- **Issue state**: roadmap `Status: ready` → Linear `Todo`; `Status: proposed` → Linear `Backlog`. (GitHub instead wrote Status as text in the body, since GitHub Issues has no such intermediate state — same underlying limitation, different workaround.)
- **Cross-links**: every migrated Linear issue carries a `links` attachment pointing at its corresponding GitHub issue URL, so the two trackers can be cross-referenced.
- Project `Full Rotation` (P-FUL-1) was reused as-is (no new project/team created); its previously-blank summary/description was filled in with a short Vision recap.

## Roadmap ID → Linear issue map

| Roadmap ID | Change ID | Linear Issue | GitHub Issue | Labels |
| --- | --- | --- | --- | --- |
| — | — | [FUL-5 — \[Roadmap\] M-1: First working training cycle](https://linear.app/full-rotation/issue/FUL-5) (epic, parent) | [#12](https://github.com/barolski/10xDevs-full-rotation/issues/12) | `roadmap` |
| F-01 | migrations-tooling | [FUL-7](https://linear.app/full-rotation/issue/FUL-7) | [#1](https://github.com/barolski/10xDevs-full-rotation/issues/1) | `roadmap`, `foundation` |
| F-02 | organizer-role-authorization | [FUL-8](https://linear.app/full-rotation/issue/FUL-8) | [#2](https://github.com/barolski/10xDevs-full-rotation/issues/2) | `roadmap`, `foundation` |
| S-01 | create-training-and-share-link | [FUL-9](https://linear.app/full-rotation/issue/FUL-9) | [#3](https://github.com/barolski/10xDevs-full-rotation/issues/3) | `roadmap`, `slice` |
| S-02 | player-signup-and-withdraw | [FUL-10](https://linear.app/full-rotation/issue/FUL-10) | [#4](https://github.com/barolski/10xDevs-full-rotation/issues/4) | `roadmap`, `slice` |
| S-03 | auto-confirm-or-cancel-training | [FUL-11](https://linear.app/full-rotation/issue/FUL-11) — **north star** | [#5](https://github.com/barolski/10xDevs-full-rotation/issues/5) — **north star** | `roadmap`, `slice`, `north-star` |
| S-04 | waitlist-auto-promotion | [FUL-12](https://linear.app/full-rotation/issue/FUL-12) | [#6](https://github.com/barolski/10xDevs-full-rotation/issues/6) | `roadmap`, `slice` |
| S-05 | player-positions-and-ratings | [FUL-13](https://linear.app/full-rotation/issue/FUL-13) | [#7](https://github.com/barolski/10xDevs-full-rotation/issues/7) | `roadmap`, `slice` |
| S-06 | generate-balanced-teams | [FUL-14](https://linear.app/full-rotation/issue/FUL-14) | [#8](https://github.com/barolski/10xDevs-full-rotation/issues/8) | `roadmap`, `slice` |
| S-07 | mark-attendance-and-lockout | [FUL-15](https://linear.app/full-rotation/issue/FUL-15) | [#9](https://github.com/barolski/10xDevs-full-rotation/issues/9) | `roadmap`, `slice` |
| S-08 | full-roster-status-view | [FUL-16](https://linear.app/full-rotation/issue/FUL-16) | [#10](https://github.com/barolski/10xDevs-full-rotation/issues/10) | `roadmap`, `slice` |
| — | — | [FUL-6 — \[Roadmap\] Open questions & parked items](https://linear.app/full-rotation/issue/FUL-6) (reference) | [#11](https://github.com/barolski/10xDevs-full-rotation/issues/11) | `roadmap` |

All 12 issues are attached to milestone `M-1: First working training cycle`. F-01 (FUL-7) is `Todo`; the other 11 are `Backlog`.

## Dependency graph wired as native relations

`blockedBy` (from each item's Prerequisites):

- F-02 (FUL-8) blockedBy F-01 (FUL-7)
- S-01 (FUL-9) blockedBy F-01 (FUL-7), F-02 (FUL-8)
- S-02 (FUL-10) blockedBy S-01 (FUL-9), F-01 (FUL-7)
- S-03 (FUL-11) blockedBy S-02 (FUL-10)
- S-04 (FUL-12) blockedBy S-03 (FUL-11)
- S-05 (FUL-13) blockedBy F-02 (FUL-8)
- S-06 (FUL-14) blockedBy S-03 (FUL-11), S-05 (FUL-13)
- S-07 (FUL-15) blockedBy S-03 (FUL-11), F-02 (FUL-8)
- S-08 (FUL-16) blockedBy S-02 (FUL-10), S-07 (FUL-15)

`relatedTo` (from each item's Parallel-with — set on one side of each pair only, Linear relations are bidirectional):

- S-01 (FUL-9) related S-05 (FUL-13)
- S-02 (FUL-10) related S-05 (FUL-13)
- S-03 (FUL-11) related S-05 (FUL-13)
- S-04 (FUL-12) related S-06 (FUL-14), S-07 (FUL-15)

## What did NOT migrate 1:1

- `## Open Roadmap Questions` and `## Parked` became a single reference issue (FUL-6), not individual work items — mirrors the GitHub decision.
- No Linear Project Update / status-update record was created — only the project's `summary`/`description` fields were filled in.
- Milestone target date left empty, matching the GitHub milestone (roadmap has no calendar dates).

## Known gap — manual sync required (same caveat as GitHub)

`context/foundation/roadmap.md` remains the single source of truth. The GitHub issues and the Linear issues are two independent snapshots taken at migration time — **nothing keeps roadmap ↔ GitHub ↔ Linear in sync automatically**:

- When `/10x-plan <change-id>` flips a roadmap item's `Status`, neither the GitHub issue nor the Linear issue updates on its own.
- When implementation starts/finishes, the roadmap's `Status`, the GitHub issue, and the Linear issue's state must each be updated manually (or via a commit/PR `Closes #N`, which only closes the GitHub side).
- If the roadmap is regenerated (new milestone, re-sequenced items), both this mapping table and `github-issues.md`'s need a manual refresh — neither is wired into any skill's automated output.
- The `blockedBy`/`relatedTo` relations in Linear are a snapshot of the roadmap's dependency chain at migration time; if Prerequisites/Parallel-with change on the roadmap, the Linear relations won't update automatically.
