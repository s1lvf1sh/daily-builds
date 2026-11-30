---
title: Turing Skin - How It Works
type: ai-project
project: Turing Skin
note: how-it-works
date: 2026-11-30
tags: [ai-project, architecture]
---

# Turing Skin: How It Works

## Overview
Two fields U and V on a 128 x 128 torus. Each step: du = Du * lap(u) - u v^2 + F (1 - u) and dv = Dv * lap(v) + u v^2 - (F + K) v, forward Euler with dt = 1 and a five-point Laplacian. U is food, V is the thing that grows by eating it. Dv is half of Du, so V stays put while U runs in to feed it, and that mismatch is what makes patterns.

## Architecture
```mermaid
flowchart TD
  A[src/rd.js engine] --> B[index.html: canvas, map, controls]
  A --> C[test/rd.test.mjs]
  D[test/oracle.py] --> C
  B --> E[test/browser.mjs, real Chromium]
```

## File map
| File | Role |
|---|---|
| `src/rd.js` | Engine: step, brush, seed, stats, classify, spectrum, stability theory |
| `index.html` | Page: dish, recipe map, controls, render loop (no dependencies) |
| `test/rd.test.mjs` | 15 Node tests |
| `test/oracle.py` | Independent Python integrator |
| `test/browser.mjs` | 22 checks in headless Chromium |

## Core mechanisms
- **Stepper**: two double-buffered Float64Arrays; V below 1e-30 is set to 0 so dying regions don't fall into slow denormal floats.
- **Brush**: a disc of radius r set to U = 0.5, V = 0.25 (erase sets 1 and 0), wrapping at the edges.
- **Stability theory**: the non-trivial steady states solve (F+K) v^2 - F v + F (F+K) = 0, which needs F >= 4 (F+K)^2; the map shades that region. At a steady state (u, v) the Jacobian is [[-v^2 - F, -2uv], [v^2, 2uv - (F+K)]]. A Fourier mode with Laplacian eigenvalue q (4 - 2cos(2 pi m / w) - 2cos(2 pi n / h)) grows per step by the largest eigenvalue of I + J - D q. The tests compare this with the simulation.
- **Feature size**: an explicit 2D DFT of V (cost about 2 million multiplications, run every 20 frames), strongest non-DC mode, wavelength 1 / |(m/w, n/h)|; reported only when at most w/4, otherwise "-" (a lone blob).
- **Classification** from numbers: empty (max V < 0.02), fading (< 0.1), flooded (over 97% of cells above 0.15), patterned, or broken (non-finite).
- **Links**: `#f=..&k=..&p=..`, parsed with range checks; anything out of range falls back to defaults.

## Data and formats
Nothing is stored or sent. The state is two Float64Arrays; the only persistence is the address hash.

## Performance
About 7,000 steps per second at 128 x 128 in Node (5,000 steps in 0.7 s). Frame rate was not measured, in headless Chromium or on a phone; at the default 12 steps per frame the engine needs about 1/600 s per frame of compute in Node, so it should be comfortable.

Related: [[Turing Skin]] · [[Turing Skin - Origin & Decisions]]
