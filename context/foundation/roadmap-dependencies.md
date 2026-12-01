---
project: "FullRotation"
created: 2026-09-22
source: context/foundation/roadmap.md
milestone: "M-1: First working training cycle"
---

# Roadmap Dependencies — M-1

Visual companion to `context/foundation/roadmap.md`'s `## Foundations` / `## Slices` sections. Solid arrows = Prerequisites (blocking, "requires"). Dashed lines = Parallel-with (non-blocking, can be built alongside). Regenerate this diagram if the roadmap's dependency graph changes — it is not wired into any skill's automated output.

```mermaid
graph TD
    classDef foundation fill:#8D8D8D,color:#fff,stroke:#333
    classDef slice fill:#26B5CE,color:#fff,stroke:#333
    classDef northstar fill:#F2C94C,color:#000,stroke:#333,stroke-width:3px

    F01["F-01<br/>Migrations tooling established"]
    F02["F-02<br/>Organizer role & authorization"]
    S01["S-01<br/>Create training & get share link"]
    S02["S-02<br/>Player signs up / withdraws"]
    S03["S-03<br/>Auto-confirm or cancel training<br/>★ north star"]
    S04["S-04<br/>Waitlist auto-promotion"]
    S05["S-05<br/>Player positions & ratings"]
    S06["S-06<br/>Generate balanced teams"]
    S07["S-07<br/>Mark attendance & lockout"]
    S08["S-08<br/>Full roster status view"]

    F01 --> F02
    F01 --> S01
    F02 --> S01
    F01 --> S02
    S01 --> S02
    S02 --> S03
    S03 --> S04
    F02 --> S05
    S03 --> S06
    S05 --> S06
    S03 --> S07
    F02 --> S07
    S02 --> S08
    S07 --> S08

    S01 -.- S05
    S02 -.- S05
    S03 -.- S05
    S04 -.- S06
    S04 -.- S07

    class F01,F02 foundation
    class S01,S02,S04,S05,S06,S07,S08 slice
    class S03 northstar
```

## Legend

- **Gray** — foundations (F-NN): infra/enabler work, not user-visible on its own.
- **Blue** — vertical slices (S-NN): user-visible outcomes.
- **Yellow, bold border** — S-03, the milestone's north star (smallest end-to-end flow proving the core hypothesis).
- **Solid arrow** — Prerequisites (`A --> B` means B requires A first).
- **Dashed line** — Parallel-with (no ordering constraint; can be worked on independently).

## Reading order (Streams, per roadmap.md)

| Stream | Theme | Chain |
| --- | --- | --- |
| A | Core sign-up & confirm loop | F-01 → F-02 → S-01 → S-02 → S-03 → S-04 |
| B | Attendance & lockout | S-07 → S-08 (joins Stream A at S-03) |
| C | Team-balance data & generation | S-05 → S-06 (S-05 joins Stream A at F-02; S-06 also needs S-03) |
