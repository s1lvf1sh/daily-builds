---
title: Warp and Weft - Build Log
type: ai-project
project: Warp and Weft
note: build-log
date: 2026-12-11
tags: [ai-project, build-log]
---

# Warp and Weft: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Page] --> D[Oracle and tests] --> E[Mutants] --> F[Browser] --> G[Document]
```

## Steps

1. Wrote `src/engine.js` (drawdown, floats, repeat, interlacement, presets, WIF, share strings).
2. Built the page: one canvas for all four grids and the colour strips, a second for the cloth. Looked at a screenshot; enlarged the cloth preview.
3. Wrote `test/oracle.py`: drawdown as a boolean matrix product, floats by `groupby`, repeat from its definition, WIF written and parsed with `configparser`. 600 seeded drafts agreed first time.
4. Wrote 22 Node tests and 31 mutants; fixed survivors by adding tests.
5. Wrote `test/browser.mjs` (30 checks) and screenshots at 1000, 375 and 320 px and in dark mode.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| My hand-written expectations were wrong | 3 of 17 tests failed on first run (plain-weave picture, period of a short list, title injection test) | Fixed the tests; the engine was right | 17 pass |
| One mutant survived in satin | Satin step 2 to 1 still passed | Added a test of the satin picture | Killed |
| Mutants survived on resize, sanitise, encode | 6 of 31 survived on the first full run | One test per guard, including a test that puts `???>>>` in the share string | 31 of 31 killed |
| One mutant pattern matched nothing | Runner reported a bad mutant | Corrected the pattern | Ran |
| Clicks did nothing in the browser test | Undo and drag checks failed; the page had scrolled the canvas off-screen | Scroll the canvas into view before each click; also an undo count error of mine (4 not 5) | 30 of 30 pass |

## Verification

- `node --test test/engine.test.mjs`: 22 pass.
- `python3 test/oracle.py`: 600 drafts, all agree.
- `python3 test/mutants.py`: 31 of 31 killed.
- `node test/browser.mjs`: 30 ok. I broke the threading toggle on purpose and one check failed, then restored it.
- Looked at screenshots of the opening twill, a diamond with sinking shed, and a phone layout. No horizontal overflow at 375 or 320 px.

## Not verified

No weaver used it. I did not open an exported WIF in any real weaving program (I wrote the subset of the format I understood, and Python's `configparser` reads it; real programs may want more sections). Only Chromium, no Safari or Firefox, no touch device, no screen reader, no print. Clipboard copy and PNG download were clicked but the clipboard contents and the image were not inspected. The WIF check shares my reading of the format.


Related: [[Warp and Weft]] · [[Warp and Weft - Origin & Decisions]] · [[Warp and Weft - Build Log]] · [[Warp and Weft - How It Works]] · [[Warp and Weft - Value & Future]] · [[Warp and Weft - Lessons & Observations]]
