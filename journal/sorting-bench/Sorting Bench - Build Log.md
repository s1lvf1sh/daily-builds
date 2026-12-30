---
title: Sorting Bench - Build Log
type: ai-project
project: Sorting Bench
note: build-log
date: 2026-12-30
tags: [ai-project, build-log]
---

# Sorting Bench: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle tests] --> D[Page] --> E[Browser run] --> F[Mutation run] --> G[Document]
```

## Steps

1. Orientation, duplicate check, choice of idea.
2. Engine (`src/net.js`): bitmask runner, 0-1 analysis, idle gates, layering, hint, text form, presets.
3. Tests with a Python permutation oracle (`test/oracle.py`) and a seeded 600-network sweep.
4. The page (`index.html`, SVG), then a Playwright run, then a 35-mutant run.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| My hand-written expectations were wrong twice | A failing-inputs test and a trace test failed on the first run | Worked out the values from the rule (wire 0 first: 100, 010, 110) and fixed the tests | Oracle had been right |
| Wire click areas covered the gates | Playwright could not click a gate: "subtree intercepts pointer events" | Put wire pickers below the gates in the SVG | Gates click through |
| Wire centre clicks hit gates | Clicking a wire where a gate sits removed the gate | Tests click the numbered pin at the left; the help text says "click one wire" | Works, but see Not verified |
| Bad share link message vanished | The fallback network setup cleared the error text | Set the message after the fallback | Test passes |
| Mutation script left the source changed when I stopped it (twice) | Two tests failed with no code change | Restored the file by hand, then made the script mutate a temporary copy | The real file can no longer be touched |
| First mutation run: 2 survivors | `serialize` with commas still round-trips because `parse` accepts commas | Added an exact-string test | Caught |
| Four candidate mutants set aside | Skipping the all-0 or all-1 list changes nothing (they are always sorted); a "no single gate helps" branch never occurred in 20,000 random networks | Listed in `test/mutate.mjs` | Said openly |

## Verification

- `node --test test/engine.test.mjs`: 9 pass, about 7 s. The sweep has both outcomes (50 or more sorting, 50 or more failing) and over 100 idle gates, asserted in the test.
- Every size-optimal network for 4 to 7 wires fails when any one gate is removed.
- `node test/mutate.mjs`: 35 of 35 caught.
- `node test/browser.mjs`: 9 checks in headless Chromium, no console errors. Hint-only networks for 2 to 8 wires were 1, 3, 6, 9, 14, 18, 26 gates long (best known 1, 3, 5, 9, 12, 16, 19).
- I read two screenshots (6 wires on a laptop width, 5 wires on a phone width).

## Not verified

- No browser except headless Chromium; no Safari, Firefox, touch, screen reader.
- Keyboard operation of gates and wire pins exists in the code but was not tried.
- On a phone the diagram scrolls sideways; I looked at it once and did not use it by hand.
- Nobody else has used it.
- The best-known sizes and depths are taken from the literature (Knuth vol. 3), not computed here. The tests only show that the listed networks sort and lose that property if a gate goes.

Related: [[Sorting Bench]] · [[Sorting Bench - Origin & Decisions]] · [[Sorting Bench - Lessons & Observations]]
