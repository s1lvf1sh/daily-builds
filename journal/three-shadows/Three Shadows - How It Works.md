---
title: Three Shadows - How It Works
type: ai-project
project: Three Shadows
note: how-it-works
date: 2026-12-01
tags: [ai-project, architecture]
---

# Three Shadows: How It Works

## Overview
A figure is a bit per cell of an n×n×n box. Its three shadows are the cells of the top (x,y), front (x,z) and side (y,z) that have any cube behind them.

## Architecture
```mermaid
flowchart TD
  E[engine.mjs: shadows, maximal figure, solve, makePuzzle, codec] --> U[index.html: layers, shadows, isometric canvas]
  E --> T[engine.test.mjs]
  O[oracle.py brute force] --> T
  B[browser.mjs Chromium] --> U
```

## File map
| File | Role |
|---|---|
| `src/engine.mjs` | All logic, no DOM |
| `index.html` | UI: four layer grids, three shadow canvases, isometric view, status |
| `test/engine.test.mjs`, `test/oracle.py`, `test/oracle-cases.json` | Tests and the independent oracle's output |
| `test/browser.mjs` | Real-browser run with real mouse clicks |

## Core mechanisms
- **Maximal figure:** a cell can be used only if its three shadow squares are all lit. The set of all such cells casts the target iff any figure does, so feasibility is one pass.
- **Counting:** depth first over those cells; include or exclude, pruning when a lit shadow square can no longer be covered. Once every square is covered, the rest of the cells are free (any subset of them keeps the shadows), so a branch adds 2^free answers at once. Counting stops at a limit and reports "N+".
- **Fewest cubes:** branch and bound with the lower bound chosen + the largest uncovered count in any one shadow (a cube covers at most one new square per shadow). Returns a witness figure, which feeds the hint button.
- **Puzzles:** grow a connected random figure from a seeded generator, keep it if it has two or more answers and a proven minimum.

## Data and formats
Link hash: `n.top.front.side`, each a string of n² zeros and ones. The decoder validates length, size 2 to 6 and characters, and the page re-solves the shadows before using them.

## Performance
Generation, measured over 30 seeds each: 3×3×3 about 1 ms, 4×4×4 at most 19 ms, 5×5×5 at most 650 ms (the generator rejects puzzles whose minimum it cannot prove within 3 million nodes). Full unit suite about 5 s.

Related: [[Three Shadows]] · [[Three Shadows - Build Log]]
