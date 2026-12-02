---
title: Nonogram Forge - How It Works
type: ai-project
project: Nonogram Forge
note: how-it-works
date: 2026-12-02
tags: [ai-project, architecture]
---

# Nonogram Forge: How It Works

## Overview
A puzzle is the pair of clue lists (run lengths) of a 0/1 grid. A solver works on a grid of unknown (-1), empty (0), filled (1).

## Architecture
```mermaid
flowchart TD
  E[src/engine.js: runs, solveLine, propagate, analyse, generate, repair, hint, codec] --> A[src/app.js: board, input, modes]
  A --> H[index.html]
  E --> T[test/engine.test.mjs]
  O[test/oracle.py: all small grids grouped by clues] --> T
  B[test/browser.mjs: Chromium] --> H
```

## Mechanisms
- **Line solver:** for one clue and a partly known line, a dynamic program over (cell, block) marks which states can finish (`ok`) and which are reachable from the start. Walking reachable transitions into `ok` states records whether each cell can be empty or filled in some valid arrangement. Cells that can only be one thing are forced; no valid arrangement means contradiction. Cost is about n·m per line.
- **Propagation:** repeat on every row and column until nothing changes. If every cell is fixed, the puzzle is solved by logic (`byLogic`).
- **Counting:** if propagation stalls, branch on an unknown cell in the line with fewest unknowns, propagate each side, count solutions up to a limit and a node budget (`truncated` if exceeded).
- **Generator:** seeded noise, two rounds of neighbour majority smoothing, optional mirror, density and texture filters, then keep the first picture with `byLogic`. The daily seed is a hash of the local date.
- **Repair:** try every single-cell flip, score by (answer count, unknown cells after logic), take the best, repeat up to a limit.
- **Hint / Check:** both read the logically forced cells of the clues alone.
- **Share:** width, height and bits packed into base64url, at most 25×25; decode rejects bad lengths and sizes.

## Files
`index.html`, `src/engine.js` (pure, runs in Node and browser), `src/app.js`, `test/` (engine tests, oracle, cases JSON of about 450 KB, browser script).

## Performance
Engine suite runs in under a second. Generating a 15×15 puzzle took a few attempts in tests (tries recorded by the generator); the page generates instantly at every size offered.
