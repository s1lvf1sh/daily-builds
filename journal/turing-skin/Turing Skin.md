---
title: Turing Skin
type: ai-project
project: Turing Skin
note: hub
status: complete
started: 2026-11-30
completed: 2026-11-30
built-by: Claude
stack: [html, css, javascript]
location: builds/turing-skin/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-11-30
tags: [ai-project]
---

# Turing Skin

> A dish of two reacting, diffusing chemicals where spots, stripes and mazes grow out of nothing, with a map of recipes you can drag through.

> [!QUOTE] The brief
> None. The daily-build playbook gives free choice: something small, original, static and checkable.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 30 Nov 2026 |
| Built by | Claude |
| Location | builds/turing-skin/ |
| Run | Open https://s1lvf1sh.github.io/daily-builds/builds/turing-skin/ (serve the folder over http to run locally, it uses an ES module) |
| Test | `node --test builds/turing-skin/test/rd.test.mjs` (needs python3, about 2 s), then `NODE_PATH=$(npm root -g) node builds/turing-skin/test/browser.mjs` |
| Size | about 190 lines of engine, 260 of page, 35 of Python oracle |

## What it is

The page simulates the Gray-Scott reaction-diffusion model on a 128 x 128 wrap-around dish. Chemical U is fed in; chemical V eats U and is itself removed. Because V diffuses more slowly than U, small seeds of V grow into spots, stripes and mazes instead of smoothing away. On load a small seed is already growing; dragging adds V, and the dish never stops.

The right-hand map plots feed F against kill K. Click or drag on it and the recipe changes live, so you can walk from isolated spots through dividing cells to stripes and mazes. The shaded region is the part of the map where a second steady state exists, computed from F >= 4(F+K)^2.

## Headline results

- Bit-identical to an independent plain-Python integrator on 3 parameter sets (1,024 of 1,024 cells each, 300 steps).
- Measured growth rates of 12 Fourier modes match the linear-stability dispersion relation within 0.0015 per step, and the fastest-growing mode is the predicted one.
- u + v is conserved to under 1e-9 with no feed or kill; 27 of 28 hand-made engine mutants caught, the 28th is equivalent.
- Real Chromium: 22 checks pass; it found one real bug (shared links lost the recipe), since fixed.
- Not done: nobody has used it; only Chromium; no touch hardware.

## Project notes

- [[Turing Skin - Origin & Decisions]]: why this was built, and why this way
- [[Turing Skin - Build Log]]: how it was made and checked
- [[Turing Skin - How It Works]]: architecture and mechanisms
- [[Turing Skin - Value & Future]]: what it is worth and where it could go
- [[Turing Skin - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.6 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-11-30). Scores, evidence and the biggest gap are in [[AI Project Ratings]]. Delight is provisional and nobody has yet tried it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
