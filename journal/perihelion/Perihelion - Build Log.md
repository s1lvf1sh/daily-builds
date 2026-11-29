---
title: Perihelion - Build Log
type: ai-project
project: Perihelion
note: build-log
date: 2026-11-29
tags: [ai-project, build-log]
---

# Perihelion: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Build] --> C[Measure] --> D[Tune] --> E[Verify] --> F[Document]
```

## Steps

1. Read the playbook, ratings, lessons and the outside-verdict log; chose a goal-driven toy over another exact calculator. Tools: Node 22, Python 3.11, Playwright Chromium (no numpy).
2. Wrote `src/orbit.js`: force law, analytic moons, leapfrog `simulate`, `findSolutions` and a seeded `generateLevel`. Timed 12 levels: 0.3 to 0.9 s each.
3. Wrote the page (canvas, pointer and keyboard aiming, preview, hint, level navigation).
4. Wrote tests: Kepler checks, generator checks, a Python RK4 oracle, a negative control, a browser run.
5. Ran everything, fixed two bugs, ran 14 hand-made mutants on the fast tests.
6. Read the screenshots (desktop after a shot, phone), wrote notes and rated.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Python oracle far too slow | `node --test` still running after 2 minutes at RK4 step 0.002 and 300 cases | Step 0.01, 120 cases, 3 solutions per level | Oracle test 80 s, still agrees 120/120 |
| "Not trivial" rule was wrong | Test flew the straight shot at max speed and it hit on level 1 | Replaced the distance-to-line check with `straightShotWins`, which flies 25 speeds; test the same | All 30 levels pass; a control (open vs blocked) can fail |
| Page crashed when a shot finished | First browser run: `undefined is not iterable` in `drawPath` | Clamp the number of points drawn to the path length | 10/10 browser checks |
| Stray junk line in a test | A leftover "sanity" assertion that compared a value with itself | Deleted | n/a |

## Verification

- `node --test test/orbit.test.mjs`: 13 of 13 pass (about 2 minutes). Printed: `oracle: 120/120 outcomes equal, 302 position checks` and `oracle: 59 solver solutions all hit`.
- Negative controls: the 3-degree-off check requires that at least one offset shot misses (so a test that always hits would fail); `straightShotWins` is tested on an open and a blocked board.
- Mutants (run on a copy against the 11 non-oracle tests): force exponent, softening removed, moon angular speed, moon direction, half-kick, crash radius, board edge, ring-size scaling, hit margin, stored solution index, minimum solutions, speed limit, triviality check, time step: **14 of 14 caught**. I did not separate "failed an assertion" from "ran past the 100 s limit or threw", so a few could be caught for a blunter reason, and I did not run the oracle tests against mutants.
- Browser: Playwright Chromium, 10 checks pass (drag, tiny pull, hint, next and previous, keyboard, today's level, 375 px overflow, console errors). I read the desktop and the phone screenshot.

## Not verified

- That anyone enjoys it. No person has played it.
- Touch input on a device; Firefox and Safari. At 375 px the launch dot is small and the pull goes off the left edge of the board (pointer capture keeps the drag working in Chromium emulation only as far as I drove it with a mouse).
- The model itself: the oracle shares my force law and rules.
- Level quality beyond solvable: difficulty was not measured as felt.
- The "Today's level" number was only checked to be at least 100.

Related: [[Perihelion]] · [[Perihelion - Origin & Decisions]] · [[Perihelion - Lessons & Observations]]
