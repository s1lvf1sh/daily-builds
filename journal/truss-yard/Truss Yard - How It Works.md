---
title: Truss Yard - How It Works
type: ai-project
project: Truss Yard
note: how-it-works
date: 2026-12-24
tags: [ai-project, architecture]
---

# Truss Yard: How It Works

## Overview

A design is `joints` (integer grid points; joints 0 and 1 are the abutments) and `bars` (`[a, b, size]`). `src/truss.js` is a pure engine with no DOM; `src/ui.js` is the canvas editor; `index.html` is the shell.

## Architecture

```mermaid
flowchart LR
  UI[ui.js: pointer, keyboard, canvas] --> E[truss.js engine]
  E --> A[analyse: cases, envelope, issues]
  A --> UI
  O[oracle.py] -. compares .-> E
```

## Core mechanisms

- **Editing rules.** A bar is refused if it duplicates one, passes through another joint, or properly crosses a bar it shares no joint with. A joint on a bar splits it, keeping its size.
- **Mechanism test.** Build the compatibility matrix (one row per bar: the unit vector at each end), remove the support degrees of freedom, row-reduce, and read the null space. Joints with nonzero entries in any null vector are the movable ones. If there is any null space, nothing else is solved.
- **Solve.** Direct stiffness: each bar adds `EA/L` times its outer product of direction cosines; Gauss elimination with partial pivoting gives displacements; bar force is `EA/L` times the stretch. Reactions are what makes each support joint balance.
- **Load cases.** Dead weight of every bar (half to each end), alone and with the truck on each interior road joint.
- **Envelope.** Per bar, the largest pull and largest push over all cases; utilisation is the larger of pull over tensile capacity and push over compressive capacity (yield or Euler `pi^2 E I / L^2`, `I = 0.5 A^2`).
- **Auto-size.** Start all bars at the thickest, choose for each the smallest size covering its envelope, re-solve (weights changed), repeat until nothing changes (up to 40 times).
- **Deck rule.** Road joints are those at y = 0; neighbours must be joined by a bar of at most 4 m.

## Data and formats

Share links and the JSON box use `{"j": [[x,y],...], "b": [[a,b,size],...]}` without the abutments. Imports are validated (grid, sizes, bar rules, at most 60 joints and 200 bars).

## File map

- `src/truss.js` engine; `src/ui.js` page script; `index.html` shell.
- `test/engine.test.mjs`, `test/browser.test.mjs`, `test/mutants.mjs`, `test/oracle.py`, `test/gen_cases.mjs`, `test/cases.json`, `test/expected.json`, `test/screenshot.mjs`.

## Performance

Engine tests run in 0.3 s; the 75-mutant run takes about 20 seconds. A solve of a 30-bar design is far below a frame; the page re-solves on every edit and slider move without visible delay. I did not measure large designs; the import cap is 200 bars, and the dense solver is cubic in joints.
