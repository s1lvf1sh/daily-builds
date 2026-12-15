---
title: Cogwise - Build Log
type: ai-project
project: Cogwise
note: build-log
date: 2026-12-15
tags: [ai-project, build-log]
---

# Cogwise: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Unit tests] --> D[Oracle] --> E[Page] --> F[Browser checks] --> G[Mutants] --> H[Document]
```

## Steps

1. Read the playbook, ratings, lessons and feedback. Same toolchain as earlier days: Node 22, Python 3.13, Playwright Chromium (no numpy).
2. Wrote `src/engine.js`: exact target parser, tooth-set parser, stage ratio table, keeper of the best K distinct ratios, search for 1 to 3 stages and an equal-centre-distance mode.
3. Wrote 15 unit tests, then `test/oracle.py` (brute force with `Fraction`) and `test/dump.mjs` to feed it.
4. Wrote the page (`index.html`, `src/app.js`): inputs, presets, results table, SVG gears with an animation loop, link hash.
5. Took screenshots, wrote `test/browser.mjs`, then `test/mutants.py`; added tests for survivors.
6. Wrote the notes, rated, published.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| A cut-off I added (error at most 50%) | The "one turn per year" preset showed no trains: 365 is out of reach of 2 stages | Removed the cut-off; scans stop once K answers are held | Unreachable targets show the nearest reachable trains. The oracle's cut-off was removed too |
| The first oracle run did not finish in two minutes | Python enumerating three stages of 15 gear sizes (about 8 million trains per case) | Three stages only for 8 or fewer sizes, two stages 16 or fewer | 600 cases in about a minute |
| Gears drawn half a tooth out of phase | The mesh check read from the DOM failed on 1, 2 and 3 stage trains with an error of exactly 0.5 | My derivation of the driven gear's angle dropped a pi; fixed one term | Worst phase error then 1.5e-6 |
| Speed check false failures | Rotation was written with 3 decimals of a degree and the test step was 0.01 rad | 5 decimals, step of 2 rad | Rendered ratios agree to 1e-5 |
| Labels piled up where two gears share a shaft | Screenshot | Each label sits inside its gear, on the side away from its partner | Readable for two stages; three-stage pictures still overlap |
| Mutant harness crashed | A mutant made the engine loop forever and the harness raised on its own timeout | Timeouts count as killed, tests cut off at 60 s | The run completes |

## Verification

- `node --test test/engine.test.mjs`: 18 tests pass.
- `python3 test/oracle.py 600`: `cases 600 comparisons 4315 mismatches 0`. Each case compares every ranked ratio, the train chosen for it and its tooth total.
- `python3 test/mutants.py`: first run 45 mutants, 5 survived (the harness had also hung once on a mutant) (reversed range accepted, lower-bound comparison, swapped pair indices, `exact` label threshold, ppm to percent switch). Two were equivalent and dropped with reasons in the file; for the other three I added tests and a test for the reversed range that my first version of the test did not really test. Final: 43 of 43 killed.
- `node test/browser.mjs`: 39 checks pass, three consecutive runs, no console errors.
- Screenshots of the page at 1000, 375 and 320 px were looked at.

## Not verified

- No person has used it. Whether real builders find the answers useful, or the three-stage pictures readable, is untested.
- The drawing is idealised; collisions between gears on different shafts, shaft lengths and tooth profiles were not modelled or checked. The three-stage picture is cluttered.
- Only Chromium. No phone, Firefox or Safari. Search time was measured on one machine only (about 150 ms for three stages over 37 gear sizes).
- The oracle shares my reading of the rules (ranking and tie order), so it checks the implementation and not whether the rules are what a user wants.
- The oracle's sizes are small (at most 16 values for two stages, 8 for three), so large-set behaviour was checked only by reasoning and by the unit tests.

Related: [[Cogwise]] · [[Cogwise - Origin & Decisions]] · [[Cogwise - Lessons & Observations]]
