---
title: Perihelion - How It Works
type: ai-project
project: Perihelion
note: how-it-works
date: 2026-11-29
tags: [ai-project, architecture]
---

# Perihelion: How It Works

## Overview

A pure engine (`src/orbit.js`, no DOM) simulates one shot at a time; the page (`index.html`) draws it, handles input and asks the engine to build levels.

## Architecture

```mermaid
flowchart TD
  N[level number] --> G[generateLevel: seeded layout]
  G --> S[findSolutions: 360 angles x 25 speeds]
  S -->|3+ hits and straight shot fails| L[level + stored solution]
  S -->|otherwise| G
  L --> P[page: drag, preview, fire]
  P --> SIM[simulate: leapfrog]
  SIM --> R[hit / crash / lost / timeout]
```

## File map

| File | Role |
|---|---|
| `src/orbit.js` | Force law, moon positions, leapfrog `simulate`, solver, level generator |
| `index.html` | Canvas rendering, pointer and keyboard input, level navigation, best-shots storage |
| `test/orbit.test.mjs` | Kepler checks, generator checks, oracle comparisons |
| `test/oracle.py` | Independent RK4 integrator with the same physical model, nothing else shared |
| `test/browser.mjs` | Playwright run of the real page |

## Core mechanisms

- **Force:** each body pulls with `gm * d / (|d|^2 + eps^2)^1.5` (Plummer softening, eps 0.4 in levels, 0 in the Kepler tests).
- **Moons:** orbit a well on a circle of radius a with angular speed sqrt(GM/a^3) (Kepler's third law); position is a closed-form function of time. They pull on the shot and are never pulled.
- **Step:** kick-drift-kick leapfrog, dt 0.02, up to 40 time units (2,000 steps). Ends on entering the ring, touching a body, leaving the board by 20 units, or timeout.
- **Level generation:** a mulberry32 seed from the level number picks start, target, 2 to 4 wells (spaced, away from start and target) and maybe a moon. A candidate is kept only if at least 3 of 9,000 scanned shots hit the ring shrunk to 80%, and no straight shot at the ring wins at any of 25 speeds. The median solution is stored for the hint.
- **Aiming:** the pull vector from the launch dot gives the direction (opposite the pull) and the speed (4 to 36, linear in pull length up to 30 units).

## Data and formats

A level is a plain object (bounds, start, target, wells, moons, eps, tmax). Best shot counts are stored under `perihelion-best-<n>` in localStorage if available; the page works without it. The URL hash is the level number.

## Performance

Generating a level takes 0.3 to 0.9 s in Node (12 levels measured), so the page shows "Building level" briefly. A shot flies in under 5 ms. The preview re-simulates on every pointer move.

Related: [[Perihelion]] · [[Perihelion - Origin & Decisions]]
