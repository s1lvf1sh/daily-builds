---
title: Wobble Tiles - Build Log
type: ai-project
project: Wobble Tiles
note: build-log
date: 2026-12-26
tags: [ai-project, build-log]
---

# Wobble Tiles: Build Log

## Process

Read the playbook and lessons; chose the tile editor; wrote the engine, a Python oracle that rebuilds outlines on its own, tests, then the page, then browser tests and mutants. All on 26 Dec 2026.

## Steps

1. `src/tiles.js`: spline, edge pairing for three types, area, crossings, placements, SVG, share link.
2. `test/gen_cases.mjs` (180 random tiles) and `test/oracle.py` (about 25 s).
3. 15 engine tests, then 3 more after mutation.
4. Page `index.html` and `src/ui.js`; `test/browser.test.mjs`.
5. 54 mutants.

## Problems and fixes

- **Three of my first tests failed, all my mistakes.** The half-turn test assumed 40 samples per edge (it is 48: five dots make six segments); a tint colour I wrote by hand was off by one (computing 128+127x0.28 gives a4, not a3); and a hostile-colour test searched for a string the SVG legitimately contains. The engine was right each time. A first draft of the hex and parallelogram pairing test also used wrong sample indices and would have passed vacuously; I rewrote it with indices worked out by hand.
- **The oracle and engine agreed first time** on 28,800 points. The oracle is my own second implementation, so a shared misreading of the geometry would not show; the independent part is that it never calls the engine's placement or pairing code and counts coverage by brute force over a 19 x 19 window.
- **Mutants: 41 of 54 first, then 45 of 54** after adding tests for wobble amplitude, SVG view size, tile margin and edge-count validation. The nine survivors: two crossing mutants only change segments sharing a vertex (orientation 0, so equivalent); the area-match tolerance (cannot be violated by construction); degenerate placements (NaN ranges give an empty loop anyway); the even-odd rule flipped (parity is the same either side); inverse matrix sign (all matrices have zero off-diagonals); two decode checks that later checks duplicate; and the wobble retry factor (a fallback to straight edges still gives valid tiles). I did not write tests for these.

## Verification

18 engine tests pass; 29 browser checks pass: real drags, arrow keys, drawing, undo, links (good, junk and hostile), SVG downloads read back, 375 px width, no console errors, and a pixel check that renders each type's saved tiling in Chromium and finds no paper-coloured pixel. A control with copies removed shows 69,662 paper pixels, so that check can fail. I read the desktop screenshot.

## Not verified

- No person used it; Delight and Use are guesses.
- Chromium only. Touch drawing was not tried (pointer events are used, but I did not test a touch device).
- Tiles whose outline touches itself at a point (not a crossing) were not studied.
- The 19 x 19 window in the oracle covers the sampled region only (points within -180 to 260).
- Page performance with very large "tiles across" was not measured (limit 7).
