---
title: Curie Dish - How It Works
type: ai-project
project: Curie Dish
note: how-it-works
date: 2026-12-07
tags: [ai-project, architecture]
---

# Curie Dish: How It Works

## Overview

Three files: `src/engine.js` (pure functions, no DOM), `src/app.js` (canvas, controls, experiments) and `index.html`. No build step, no dependencies.

```mermaid
flowchart LR
  S[Spins: Int8Array] --> W[sweep: Metropolis]
  W --> S
  S --> R[Readouts and canvas]
  O[Onsager and exact enumeration] --> R
  B[Brush] --> S
```

## Mechanisms

- **State.** An Int8Array of +1 and -1 on an L x L torus; L is 4, 32, 64 or 128.
- **Energy.** E = -sum over bonds s_i s_j - h sum s_i, each bond counted once (right and down neighbours).
- **Sweep.** L x L attempts at random sites. Flipping spin i costs dE = 2 s_i (sum of neighbours + h). Accept if dE <= 0, else with probability exp(-dE / T). This obeys detailed balance, which the 3x3 test checks against all 512 Boltzmann weights.
- **Exact theory.** Tc = 2 / ln(1 + sqrt 2) = 2.269. Magnetisation (1 - sinh^-4(2/T))^(1/8) below Tc. Energy by Onsager's elliptic-integral formula, with K from the arithmetic-geometric mean. For 4x4, `exactSmall` sums all 65,536 states.
- **Trace.** Hot start, then 36 temperatures from 4 to 0.6, each 150 burn-in sweeps and 80 measured. The field loop runs 160 steps of 3 sweeps while h goes 0, +1.5, -1.5, 0.
- **Drawing.** The grid is an ImageData of L x L pixels scaled by CSS (`image-rendering: pixelated`). Pointer capture lets a drag leave the canvas.

## Files

| File | Role |
|---|---|
| `src/engine.js` | simulation and exact results |
| `src/app.js` | page logic; exposes `window.__dish` for tests |
| `test/` | unit tests, oracle, mutants, browser script, generated cases |

## Performance

64 x 64 at 20 sweeps per frame in headless Chromium kept up through a full 36-point trace (about 9 s of the 120 s allowed). Each sweep costs 4096 random-site attempts. Not measured on a phone.

Related: [[Curie Dish]] · [[Curie Dish - Build Log]] · [[Curie Dish - Value & Future]]
