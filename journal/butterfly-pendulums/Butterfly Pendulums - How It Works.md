---
title: Butterfly Pendulums - How It Works
type: ai-project
project: Butterfly Pendulums
note: how-it-works
date: 2026-12-10
tags: [ai-project, architecture]
---

# Butterfly Pendulums: How It Works

## Overview

An engine of pure functions (`src/engine.js`) and a page script (`src/app.js`) that owns state, drawing and controls. State of one pendulum is `[theta1, theta2, omega1, omega2]` with angles from straight down.

## Architecture

```mermaid
flowchart TD
  E[engine.js: deriv, RK4, flipTime, separation, growthRate] --> A[app.js]
  A --> S[Stage: arms and trails]
  A --> C[Chart: log separation]
  A --> M[Map: flip times, click to start]
  M -->|click sets angles| A
  O[oracle.py: Hamiltonian RK4] --> J[oracle.json]
  J --> T[engine.test.mjs and browser.mjs]
```

## File map

| File | Role |
|---|---|
| `index.html` | Layout and styles |
| `src/engine.js` | Physics and measurements, usable in Node and browser |
| `src/app.js` | Animation loop, drawing, map, controls |
| `test/oracle.py` | Independent Hamiltonian oracle, writes `oracle.json` |
| `test/engine.test.mjs` | 16 Node tests |
| `test/browser.mjs` | 15 Chromium checks |
| `test/mutants.py` | 27 engine mutants |
| `test/shot.mjs` | Screenshot helper (not a test) |

## Core mechanisms

- **Dynamics.** With equal masses and rods, the accelerations solve `[2, c; c, 1] a = r` where `c = cos(theta1 - theta2)`, `det = 2 - c^2`. Energy is `w1^2 + w2^2/2 + w1 w2 c - 2g cos(theta1) - g cos(theta2)`.
- **The fan.** Pendulum i starts at `theta1 + gap (i - (n-1)/2)`, so the fan is centred on the chosen start. All start at rest.
- **Separation.** `sqrt(dtheta1^2 + dtheta2^2 + (domega1^2 + domega2^2)/g)` with angle differences wrapped to (-pi, pi].
- **Growth.** The least-squares slope of ln(separation) against time, using only samples above 1.5 times the starting gap and below 0.05. Fewer than 3 samples gives no readout.
- **Flip map.** For each cell centre, the first time either arm passes `|theta| > pi`, up to 10 s, step 0.01. Cells that never flip are dark. Computed in 12 ms slices so the page stays responsive.

## Data and formats

No storage, no network. `oracle.json` holds oracle output for the tests.

## Performance

Map: 8,100 cells in about 1.7 s in headless Chromium (software rendering container). Physics: at most 150 pendulums times at most 8 sub-steps per frame at 1x. Frame rate was not measured on real devices.

Related: [[Butterfly Pendulums]] · [[Butterfly Pendulums - Origin & Decisions]]
