---
title: Palette Doctor - How It Works
type: ai-project
project: Palette Doctor
note: how-it-works
date: 2026-12-23
tags: [ai-project, architecture]
---

# Palette Doctor: How It Works

## Overview

A pure engine (`src/palette.js`) and a thin page (`src/ui.js`). The engine has no DOM access and runs in Node for tests and in the browser.

## Architecture

```mermaid
flowchart TD
  A[hex text] --> B[parseList]
  B --> C[simulate x4 visions]
  C --> D[toLab]
  D --> E[deltaE CIEDE2000]
  E --> F[analyse: pair table]
  E --> G[energy]
  G --> H[repair]
  E --> I[generate]
  F --> J[page]
  H --> J
  I --> J
```

## File map

| File | Role |
|---|---|
| `src/palette.js` | parsing, simulation, Lab, CIEDE2000, contrast, analysis, repair, generator |
| `src/ui.js` | swatch table, pair list, buttons, share link |
| `test/oracle.py` | independent Python implementation of the numbers |
| `test/gen_cases.mjs`, `cases.json`, `expected.json` | seeded cases and the oracle's answers |
| `test/engine.test.mjs`, `browser.test.mjs`, `mutants.mjs` | the three checks |

## Core mechanisms

- **Simulation:** sRGB to linear, multiply by the 3 by 3 matrix for the vision type, clamp to 0..1, back to sRGB. Normal vision is the identity.
- **Distance:** simulated colours to CIE Lab (D65), then CIEDE2000. A pair's gap is the smallest over the four visions.
- **Energy:** the sum, over pairs and visions, of the squared shortfall below the target. Zero means every pair passes.
- **Repair:** repeat up to 40 times: for each unlocked colour that is in a failing pair, score every one of 13,824 candidate colours as (energy with that colour swapped in) + 0.05 x (move in Lab)^2; take the best swap over all colours; stop when the energy is zero or no swap lowers it. `ok` is reported from a fresh analysis, never assumed.
- **Generate:** over a 12-level grid with lightness 20 to 92, repeatedly take the colour whose smallest gap to the background and chosen colours (all visions) is largest.

## Data and formats

Hex in, hex out. Share address: `#c=rrggbb,...&t=gap`, read by a strict pattern and ignored if it does not match.

## Performance

Candidate table (13,824 colours x 4 visions) builds once, then repair of six colours takes about 1.3 s; generation of six colours about 60 ms. Repair runs after a short timeout so the page can show "Searching".

Related: [[Palette Doctor]] · [[Palette Doctor - Origin & Decisions]]
