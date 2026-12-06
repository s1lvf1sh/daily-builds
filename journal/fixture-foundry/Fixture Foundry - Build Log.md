---
title: Fixture Foundry - Build Log
type: ai-project
project: Fixture Foundry
note: build-log
date: 2026-12-06
tags: [ai-project, build-log]
---

# Fixture Foundry: Build Log

## Process

```mermaid
flowchart LR
  A[Choose] --> B[Engine] --> C[Tests] --> D[Oracle] --> E[Page] --> F[Browser] --> G[Mutants] --> H[Document]
```

## Steps

1. Read the playbook and recent lessons; chose a fixture and bracket maker.
2. Wrote `src/engine.js`. Break counts were far above the minimum, so I searched simple home/away rules with a throwaway script and picked the one giving n minus 2.
3. Wrote 14 Node tests, then the Python oracle, then the page and 20 browser checks, reading desktop, bracket and phone screenshots.
4. Ran 18 mutants, added three tests for survivors, reran.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| First home/away rule gave 36 breaks for 8 teams | A probe script printed breaks against n minus 2 | Tried eight rules; "even position in the circle is home" gave n minus 2 | Equal to the minimum for every even n to 32 |
| My hand-written round order for 4 teams was wrong | The first test failed | Derived the expected order from the circle rule instead of guessing | Pass |
| Bracket had no Final column and misaligned headers | Screenshot | Labelled columns by teams remaining, moved headers outside the flex area | Final shown, columns aligned |
| Broken-link browser check passed vacuously | A same-document hash change does not reload | Used a fresh page | Real check |
| 3 of 18 mutants survived | Mutation run | Added tests: rests in a row, all four CSV guard characters, shuffle uniformity | 18 of 18 killed |

## Verification

- 17 Node tests pass. The oracle (Python, own code, no shared logic) rechecks 62 schedules and 63 brackets, recomputes breaks from the games, brute-forces minimum breaks for 3 to 6 teams, and for 4 teams over every schedule.
- 20 browser checks in headless Chromium pass: counts, refusals, HTML escaping, CSV byte-identical to the engine, link round trip, 375 px with no horizontal scroll, no console errors.
- 18 of 18 mutants killed. Three were killed only by tests I wrote after they survived, so that count is not a first-try result.

## Not verified

- The claim that n minus 2 is the lowest possible for every even n comes from my memory of the literature (de Werra). I confirmed it by brute force only for 4 (all schedules) and 6 (the engine's pairing only).
- No real organiser has used it. Only Chromium was tried. Printing was not tested beyond the CSS existing. Clipboard copy was not tested in a browser with permissions. Screen readers and keyboard use were not tried.
- The home-and-away join breaks were not minimised or measured separately.
