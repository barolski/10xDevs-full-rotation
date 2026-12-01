---
project: "FullRotation"
created: 2026-09-22
updated: 2026-09-22
repo: barolski/10xDevs-full-rotation
source: context/foundation/roadmap.md
github_milestone: "M-1: First working training cycle"
github_milestone_number: 1
---

# GitHub Issues — roadmap migration

`context/foundation/roadmap.md`'s Milestone M-1 was migrated to GitHub Issues on 2026-09-22 via `gh` CLI. This doc records the mapping and the format decisions so future migrations (M-2 and beyond) stay consistent, and so anyone reading the roadmap knows where the corresponding tracked work lives.

## Why GitHub Issues

The repo (`barolski/10xDevs-full-rotation`) has no external task tracker (no Jira/Linear) — native GitHub Issues is the task-management system in use. At migration time the repo had only the default label set, no milestones, and no issue templates.

## Format used

- **1 GitHub Milestone** per roadmap milestone — `M-1: First working training cycle`, no due date (the roadmap deliberately carries no calendar dates/estimates, and the milestone follows that).
- **1 tracking issue ("epic")** per roadmap milestone — checklist linking every work issue, plus Vision recap, North star callout, and the Streams table lifted from the roadmap.
- **1 issue per `F-NN`/`S-NN` roadmap item** — title from the roadmap's `## Backlog Handoff` suggested issue title, prefixed with the roadmap ID. Body carries Outcome, Change ID, PRD refs, Prerequisites/Unlocks/Parallel-with (as `#N` issue links), Blockers, Unknowns, Risk, Status.
- **1 reference issue** for `## Open Roadmap Questions` + `## Parked` — not work to do, kept separate from the epic so it doesn't get mistaken for a checklist item.
- **4 new labels**: `roadmap` (every migrated issue), `foundation` (F-NN only), `slice` (S-NN only), `north-star` (the one slice that is the milestone's validation slice).

## Roadmap ID → GitHub issue map

| Roadmap ID | Change ID                       | GitHub Issue                                                                 | Labels                         |
| ---------- | --------------------------------- | -------------------------------------------------------------------------------- | --------------------------------- |
| —          | —                                  | [#12 — \[Roadmap\] M-1: First working training cycle](https://github.com/barolski/10xDevs-full-rotation/issues/12) (epic/tracking) | `roadmap`                          |
| F-01       | `migrations-tooling`              | [#1](https://github.com/barolski/10xDevs-full-rotation/issues/1)                 | `roadmap`, `foundation`            |
| F-02       | `organizer-role-authorization`    | [#2](https://github.com/barolski/10xDevs-full-rotation/issues/2)                 | `roadmap`, `foundation`            |
| S-01       | `create-training-and-share-link`  | [#3](https://github.com/barolski/10xDevs-full-rotation/issues/3)                 | `roadmap`, `slice`                 |
| S-02       | `player-signup-and-withdraw`      | [#4](https://github.com/barolski/10xDevs-full-rotation/issues/4)                 | `roadmap`, `slice`                 |
| S-03       | `auto-confirm-or-cancel-training` | [#5](https://github.com/barolski/10xDevs-full-rotation/issues/5) — **north star** | `roadmap`, `slice`, `north-star`   |
| S-04       | `waitlist-auto-promotion`         | [#6](https://github.com/barolski/10xDevs-full-rotation/issues/6)                 | `roadmap`, `slice`                 |
| S-05       | `player-positions-and-ratings`    | [#7](https://github.com/barolski/10xDevs-full-rotation/issues/7)                 | `roadmap`, `slice`                 |
| S-06       | `generate-balanced-teams`         | [#8](https://github.com/barolski/10xDevs-full-rotation/issues/8)                 | `roadmap`, `slice`                 |
| S-07       | `mark-attendance-and-lockout`     | [#9](https://github.com/barolski/10xDevs-full-rotation/issues/9)                 | `roadmap`, `slice`                 |
| S-08       | `full-roster-status-view`         | [#10](https://github.com/barolski/10xDevs-full-rotation/issues/10)               | `roadmap`, `slice`                 |
| —          | —                                  | [#11 — \[Roadmap\] Open questions & parked items](https://github.com/barolski/10xDevs-full-rotation/issues/11) (reference) | `roadmap`                          |

All 12 issues are in milestone `M-1: First working training cycle` and currently `OPEN` / unassigned.

## What did NOT migrate 1:1

- `## Open Roadmap Questions` and `## Parked` became a single reference issue (#11), not individual work items — they aren't implementation tasks.
- Roadmap `Status` values (`ready` / `proposed` / `blocked`) were written into each issue body as text only — GitHub Issues has no native intermediate state between open/closed, so this isn't kept in sync automatically (see Known gap below).
- No GitHub Project (kanban board) was created — the user chose the plain-issues format without a board.

## Known gap — manual sync required

`context/foundation/roadmap.md` remains the source of truth; the GitHub issues are a snapshot taken at migration time. Nothing keeps them in sync automatically:

- When `/10x-plan <change-id>` starts on one of these items, the roadmap flips that item's `Status` to `planning` — the matching GitHub issue does not update on its own.
- When implementation starts/finishes and the roadmap's `Status` moves to `in-progress`/`done`, the corresponding GitHub issue should be manually updated/closed (or closed via a commit/PR that references `Closes #N`).
- If the roadmap is regenerated (new milestone, re-sequenced items), this mapping table needs a manual refresh — it was not wired into any skill's automated output.
