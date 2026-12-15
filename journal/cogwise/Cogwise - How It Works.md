---
title: Cogwise - How It Works
type: ai-project
project: Cogwise
note: how-it-works
date: 2026-12-15
tags: [ai-project, architecture]
---

# Cogwise: How It Works

## Overview

```mermaid
flowchart LR
  T[target text] --> P[exact fraction p/q]
  G[tooth set] --> R[stage ratios: one per reduced fraction]
  P --> S[search 1, 2 or 3 stages]
  R --> S
  S --> K[keeper: best 12 distinct ratios]
  K --> UI[table]
  UI --> D[SVG gears + animation]
```

## Components

| File | Role |
|---|---|
| `src/engine.js` | Everything numerical. Runs in a browser tab and in Node, no dependencies |
| `src/app.js` | Form, table, SVG drawing, animation loop, link hash |
| `index.html` | Layout, light and dark themes, reduced-motion rule |
| `test/` | Unit tests, Python oracle, mutants, headless browser run |

## Mechanisms

- **Exact target.** `3.14159` becomes 314159/100000 as BigInts, reduced. Errors are |N·q − D·p| / (D·p) with N/D the train's reduced ratio, so ranking never touches floating point. A float is used only to decide where to scan and when to stop.
- **Stage ratios.** Every ordered pair of different tooth counts gives a/b. One entry is kept per reduced fraction (the pair with the fewest teeth), which shrinks 76 gear sizes from 5,700 pairs to 3,934 ratios.
- **Two stages.** For each ratio r1 the partner must be near target / r1. Binary search the sorted ratios there and scan outwards both ways, stopping once the error exceeds the 12th best so far.
- **Three stages.** Build all M² products of two stage ratios, sort them, then for each third ratio search the sorted products the same way. Limited to M² ≤ 2.2 million.
- **Keeper.** A map from reduced overall ratio to its best train under (error, stages, teeth, text). It holds at most 12 entries and remembers the worst, so a returning ratio with a better train can replace its entry.
- **Equal centre distance.** Group all pairs by tooth sum a + b, and combine pairs inside each group. The single-stage answers are added.
- **Drawing.** A gear with z teeth has pitch radius z/2 (module 1) and a trapezoid tooth path. Shaft k+1 sits at the stage's centre distance (a + b)/2 from shaft k, in a fixed direction per stage. Phases follow the mesh rule: with contact direction δ, the driven gear's angle is ψB = δ + π − π/b − (ψA − δ)·a/b, so a tooth of one faces a gap of the other at any angle. A compound driver turns with its shaft.
- **Link.** The hash holds target, tooth set, stage count, centre-distance flag and selected row; opening it reruns the search.

## Performance

On the test machine: pi over 76 gear sizes and two stages about 20 ms; three stages over 37 sizes (700 ratios, 490,000 pairs) about 150 ms. Memory is dominated by the pair table (about 20 bytes per pair), hence the 2.2 million cap.

Related: [[Cogwise]] · [[Cogwise - Build Log]]
