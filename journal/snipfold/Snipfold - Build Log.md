---
title: Snipfold - Build Log
type: ai-project
project: Snipfold
note: build-log
date: 2026-12-19
tags: [ai-project, build-log]
---

# Snipfold: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Page] --> D[Oracle] --> E[Mutants] --> F[Browser] --> G[Document]
```

## Steps

1. Read the playbook, ratings and lessons; listed `builds/`. Toolchain: Node 22, Python 3.13, Playwright Chromium (no numpy).
2. Wrote `src/snip.js`: fold, even-odd test, raster, flood fill, SVG, share format, seeded "surprise". A first check: one triangle in a 6-fold sheet cut 6.95% against an analytic 6.88% at 300 px.
3. Built the page and read desktop screenshots; the second screenshot (a ring-like cut) already showed the hub separate from the rim.
4. Wrote the Python oracle (complex-number images, ray casting, union-find), 300 cases in 18 s, and 16 Node tests. 
5. Ran 54 mutants, added tests for the survivors, wrote 31 browser checks, read screenshots, documented and rated.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Two of my analytic-area test polygons were outside the wedge | Cut 72.5% against an expected 85.6% for n = 8, and 67.3% against 68.8% for n = 12 | Corrected the test shapes (a corner at 45 degrees in a 22.5 degree wedge; one at 18 degrees in a 15 degree wedge) | The engine was right both times |
| Tint drawn at the wrong offset (written wrongly) | Read the code while writing the browser check | Draw the 300 px grid over exactly `[-R, R]` | Pieces line up with the disc |
| Snap-to-fold used the radius, not the projection | Reading the code | Project onto the fold line | Snapped corners lie exactly on the edge (browser check) |
| 10 of 54 mutants survived | First mutation run | Added tests: boundary convention of the point test, default grid size, SVG radius and fill rule, number parsing, sliver check | 51 killed; three equivalent |
| Escape did nothing in a browser test | The Undo button still had focus | Focus the wedge first (a test bug, not a page bug) | Passes |

## Verification

- `node --test test/engine.test.mjs`: 21 pass, 0 fail. This includes a test that deliberately runs the sheet with the wrong fold count and requires the oracle comparison to notice.
- Oracle: 479,900 pixels compared, 0 disagreements, 100 skipped within 1e-7 of an edge; counts of pieces, specks, disc and cut pixels agree in all cases without an ambiguous pixel.
- Mutants: 54 tried, 44 killed first time, 51 after added tests. Survivors, judged equivalent (reasons, not proofs): "fold negative angle" (the floor already puts a negative angle into range), "clamp origin" (`atan2(0, 0)` is 0, so the origin comes back as `[0, 0]` anyway), "surprise area" (the sliver filter never triggered over 6,600 seeds; it is a safety net).
- Browser: 31 checks in headless Chromium. I read the desktop, ring and 375 px screenshots.
- Test failing on purpose: the wrong-fold-count test, and the mutants.

## Not verified

- No person used it. I did not test a mouse drag across a fold edge on a high-density screen, a screen reader, Firefox or Safari.
- The oracle shares my definition of a cut, so it checks the code and not the idea.
- Whether the tinted blocks look good enough: they are blocky at 300 px and I left it.
- Bridges narrower than one grid cell, and whether the SVG cuts cleanly on a real machine.

Related: [[Snipfold]] · [[Snipfold - Origin & Decisions]] · [[Snipfold - Lessons & Observations]]
