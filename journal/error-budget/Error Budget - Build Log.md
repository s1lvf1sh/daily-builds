---
title: Error Budget - Build Log
type: ai-project
project: Error Budget
note: build-log
date: 2026-12-08
tags: [ai-project, build-log]
---

# Error Budget: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Unit tests] --> E[Page] --> F[Browser] --> G[Mutants] --> H[Document]
```

## Steps

1. Wrote the engine: parser, forward-mode derivatives, variable-line reader, exact decimal rounding, seeded simulation, `analyze`.
2. Wrote `make-cases.mjs` (22 hand-picked and 300 seeded random formulas, plus 1,510 rounding cases) and the Python oracle.
3. Wrote 17 unit tests, then the page and a 20-check browser script; read desktop and phone screenshots.
4. Ran 34 mutants; two survived; added a test for each and re-ran those two.
5. Wrote the notes, rating and index entries.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| **Real engine bug:** a value that rounds to zero printed as `00` or `0000000` | First oracle run: 9 rounding disagreements, e.g. 167.2 ± 988.9 printed `0000 ± 1000` | `fixed()` returns `0` when the rounded integer is zero | 1,510 of 1,510 agree |
| Oracle disagreed on 4 cases | `cbrt` of a negative number (Python's complex principal root is complex), and the oracle compared derivatives of exact inputs the engine does not track | Oracle's real cube root; skip partials of exact inputs | 0 disagreements |
| First rounding of 9.81 ± 0.096 gave `9.81 ± 0.10` | Reading my own spot check | Carry rule: if one-figure rounding reaches 10, move up one place, giving `9.8 ± 0.1` | Test and oracle agree |
| One unit test expectation wrong | `9.810 ± 0.012` is correct (same decimal place as the ±); I had written `9.81` | Fixed the test, not the engine | 17 of 17 |
| Table said "Halving any of the others would do less" with one input | Phone screenshot | Only shown with more than one input | Fixed |
| Two mutants survived | Both halves of the nonlinearity flag (spread threshold, bias threshold) were covered only by cases that tripped both | Added `x^2` (bias only) and `x + 0.5(x-1)^3` at 1 ± 0.5 (spread only) | 34 of 34 killed (the other 32 were not re-run, since only a test was added) |

## Verification

- Node: 18 of 18 tests pass.
- Oracle: 322 cases, 305 compared and 0 disagreements, 17 refused by both; 40 simulations cross-checked (spread within 3%, mean within 0.05 sd); 1,510 of 1,510 rounding cases exact. Takes about 20 s.
- Browser (Chromium): 20 of 20 checks. I did not make a browser check fail on purpose; the unit tests and oracle were made to fail (the `00` bug, 34 mutants), the browser script was not.
- Screenshots read: desktop default example and phone width (no sideways scroll at 390 px). I did not read the nonlinear-warning screenshot.

## Not verified

Only Chromium, no Firefox or Safari. The oracle shares my understanding of the method (first-order quadrature) and of the rounding convention, so it proves the code does what I intend, not that the convention is the right one; I checked a handful of textbook results by hand (product rule, pendulum) but not against a published worked example. The simulation tolerance (3% of spread) is looser than the sampling error, so it would not catch a 2% error. Performance on a phone and with long formulas is untested. Nobody else has used it.

Related: [[Error Budget]] · [[Error Budget - Origin & Decisions]] · [[Error Budget - Lessons & Observations]]
