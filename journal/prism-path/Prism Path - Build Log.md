---
title: Prism Path - Build Log
type: ai-project
project: Prism Path
note: build-log
date: 2026-12-22
tags: [ai-project, build-log]
---

# Prism Path: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Build] --> C[Measure] --> D[Tune] --> E[Verify] --> F[Document]
```

## Steps

1. Read the playbook, ratings, lessons and feedback; checked the toolchain (Node 22, Python 3.13, Playwright Chromium).
2. Wrote the engine (`src/prism.js`): tracing, the exact solver, the seeded generator.
3. First generator placed hidden mirrors at random cells; only 3 of 30 seeds gave a level. Changing it to walk the beam (go a random distance, place a mirror, turn) gave 60 of 60 seeds, with budgets 3 (26), 4 (28) and 5 (6) (the figures after the shuffle fix below are 34, 19 and 7).
4. Wrote the oracle (`test/oracle.py`) and 11 engine tests, then the page and 18 browser checks.
5. Ran a 37-mutant check; 4 survived; added two tests; reran.

## What went wrong

- **Levels differed between Node and Chromium.** The browser test showed seed 7 with a different budget on the page than in Node. Cause: I shuffled with `sort(() => random() - 0.5)`, which is not a valid comparator, so the result depends on the engine's sort. Replaced with a Fisher-Yates shuffle on a sorted list. This would have given different "daily" puzzles to different browsers, and no engine test could see it; only the page test did. The golden-level test now pins two levels.
- My first hand-written tests had garbled expected values and a syntax error; I rewrote them with the values worked out cell by cell.
- The keyboard test assumed cell 1 was empty on level 7; it is a wall. It now picks a seed whose first two cells are empty.
- Four mutants survived the first run: a mirror placed on a ring or half mirror being honoured, and three generator changes (seed mixing, random shift, wall count). Two tests (golden levels, and a placed-on-ring check I had to fix once more) killed all of them; the full set was rerun at the end.

## Results

Engine: 11 tests pass. Oracle: 600 trace cases and 250 solver cases agree. Browser: 18 checks pass. Mutants: 37 of 37 killed on the final full rerun.

## What was not checked

- No person has played it. Whether levels are fun, too easy or too hard is unknown; budgets of 3 to 5 on 8 by 8 are my guess.
- Only Chromium; no Firefox, Safari, or real touch device (375 px width was checked with a mouse click).
- Levels are not checked for a unique solution; many have several, and Hint shows one of them.
- Whether the Node and browser generators agree for every seed was checked only for the seeds used in tests (7, 12, today, level of 22 Dec 2026 by screenshot), not for all seeds. The generator uses only integer arithmetic and a deterministic sort, but I did not sweep it across browsers.
- Screen-reader use was not tested; the board has an aria-label that changes, nothing more.
