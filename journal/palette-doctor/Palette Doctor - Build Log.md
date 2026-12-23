---
title: Palette Doctor - Build Log
type: ai-project
project: Palette Doctor
note: build-log
date: 2026-12-23
tags: [ai-project, build-log]
---

# Palette Doctor: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Build] --> C[Measure] --> D[Tune] --> E[Verify] --> F[Document]
```

## Steps

1. Read the playbook, ratings, lessons and feedback; checked the toolchain (Node 22, Python 3.13, Playwright Chromium).
2. Wrote the engine (`src/palette.js`) and checked CIEDE2000 against the published test pairs from memory first; all 17 matched to 4 decimals, so the formula is right before any oracle existed.
3. Repair took 4 s for six colours. Restricting moves to colours in failing pairs and shrinking the candidate grid from 32 to 24 levels per channel brought it to about 1.3 s.
4. Wrote `test/oracle.py` (CIEDE2000 in degrees, Lab by the epsilon/kappa rule), the case generator, and 14 engine tests; then the page and 20 browser checks; then the mutation run.
5. The first mutation run (50 mutants) killed 44. Survivors: two equivalent mutants, and four real gaps (the energy function was never called directly, a gap exactly at the limit, the default background, and `fixed` colours in the generator). Added a test and two oracle cases; reran the whole set: 48 of 50 killed; the two survivors are equivalent (`de gray hue`: the hue difference is multiplied by a zero chroma product anyway; `parse case`: hex digits parse the same in either case)

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| My expected value for protan red was wrong | A test failed: I had guessed "dark and nearly gone"; the model gives about (109, 95, 0), a dark olive | Fixed the test to the real behaviour | Passes |
| Browser test read a stale `data-repair` | A wait returned at once on the second repair | The page now clears the flag when repair starts | Passes |
| Locks persisted after retyping the colours | Two near-identical reds could not be repaired in the test | Typing clears the "keep" ticks | Passes |
| The first mutant run aborted | A bad pattern string for the gamma exponent | Fixed and added an up-front pattern check | Ran to the end |
| New generator test failed | My test counted the distance between the background and the kept colours, which the generator does not control | Test counts only pairs involving a generated colour | Passes |

## Verification

- `node --test test/engine.test.mjs`: 15 tests pass.
- Oracle: 400 Lab pairs, 300 colours in Lab and three simulations, 150 palettes, 30 repairs, 16 generated palettes, plus a brute-force best 2-colour palette (49.42; greedy reaches 46.79).
- `node test/browser.test.mjs`: 20 checks pass in headless Chromium (painted swatches equal the engine's, repair, undo, keep, junk and hostile input, share links, clipboard, 375 px width, no console errors). I read desktop and phone screenshots.
- Mutants: 48 of 50 killed; the two survivors are equivalent (`de gray hue`: the hue difference is multiplied by a zero chroma product anyway; `parse case`: hex digits parse the same in either case)

## Not verified

- No person with colour-blindness has looked at the output, so whether the models match real vision, and whether repaired palettes are usable in practice, is unknown.
- The three vision matrices were re-typed into the oracle, so they are not independently checked; I only confirmed each row sums to 1 (white is preserved).
- The gap threshold of 10 is my rule of thumb.
- Only Chromium; no Firefox or Safari; no real screen-reader pass.
- Repair quality (is the result pleasing?) is unmeasured; only that it meets the gap.

Related: [[Palette Doctor]] · [[Palette Doctor - Origin & Decisions]] · [[Palette Doctor - Lessons & Observations]]
