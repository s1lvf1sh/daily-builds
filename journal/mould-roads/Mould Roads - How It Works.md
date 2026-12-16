---
title: Mould Roads - How It Works
type: ai-project
project: Mould Roads
note: how-it-works
date: 2026-12-16
tags: [ai-project, how-it-works]
---

# Mould Roads: How It Works

## Overview

Each road is a pipe with conductance D divided by its length. A step picks one pair of towns, pushes one unit of current in at one and out at the other, and reads the flow Q on every road. Then every road moves toward the flow it carried: D grows by dt times (|Q| to the power g, minus D). g is the trunk bias. Roads that carry nothing decay to a tiny floor (1e-6) and stop being drawn.

## Architecture

```mermaid
flowchart LR
  P[Pairs of towns, in order] --> S[Solve potentials by conjugate gradients]
  S --> Q[Flow Q on each road]
  Q --> U[Update D toward Q^g]
  U --> S
  U --> M[Metrics from the widths at the end of each round]
  M --> V[Canvas and readouts]
```

## File map

| File | Role |
|---|---|
| `src/engine.js` | Lattice, solver, growth rule, metrics. Works in the browser and in Node |
| `src/app.js` | Canvas drawing, clicks and drags, presets, the round snapshot, readouts |
| `index.html` | Page and styles |
| `test/engine.test.mjs` | 17 unit tests |
| `test/dump.mjs`, `test/oracle.py` | Random cases and the independent Python oracle |
| `test/mutants.py` | 59 engine mutants |
| `test/browser.mjs` | Headless Chromium checks |

## Core mechanisms

- **Lattice**: 24 columns by 15 rows, odd rows shifted half a step, each node joined to up to 6 neighbours (1,003 roads: 15 rows of 23 across, plus 14 row pairs of 47 slanting). Positions are jittered by up to 0.28 with a seeded generator, so lengths run from 0.49 to 1.61.
- **Solver**: the weighted graph Laplacian is symmetric positive semi-definite; the right side has one unit in and one out, so conjugate gradients with a Jacobi preconditioner works without grounding. Only the component holding the source is used, so lakes that split the map do not break it. A pair in different components is skipped (the step returns -1).
- **Growth**: explicit Euler, dt 0.15 in the page (0.5 default in the engine). One pair per step, cycling through all pairs in index order.
- **Active roads**: width at least 3% of the widest. Length, MST (Euclidean, Prim), Dijkstra detours and counts all use that set.
- **Round snapshot**: the page draws and measures the widths as they stood at the end of the last full round of pairs, so the picture does not flicker with the current pair.

## Data and formats

No saved data. Presets are lists of lattice columns and rows. Save PNG exports the canvas.

## Performance

About 0.6 ms a step on the default lattice (400 steps in 225 to 280 ms in Node, 116 solver iterations on average). The page runs 6 steps a frame by default, up to 24. One pair of towns at bias 1.5 settles in under 500 steps at dt 0.5.

Related: [[Mould Roads]] · [[Mould Roads - Origin & Decisions]] · [[Mould Roads - Build Log]] · [[Mould Roads - How It Works]] · [[Mould Roads - Value & Future]] · [[Mould Roads - Lessons & Observations]]
