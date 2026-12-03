---
title: Ratio Ramp - Build Log
type: ai-project
project: Ratio Ramp
note: build-log
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp: Build Log

## Process
```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Python oracle] --> D[Node tests] --> E[Page] --> F[Browser run] --> G[Mutants] --> H[Document]
```

## Steps
1. Wrote the engine: sRGB and OKLab maths, luminance bisection at fixed hue with gamut-limited chroma, 8-bit quantisation, step distance helpers, share codec.
2. Wrote `oracle.py` (contrast from hex, reference values via an XYZ route, brute-force vividness scan) and `make-cases.mjs` to hand it 216 engine ramps.
3. Wrote 16 Node tests including one that runs the oracle.
4. Wrote the page and a Chromium script; read desktop and phone screenshots.
5. Ran 28 hand-made mutants.

## Problems and fixes
| Problem | How it showed up | Change | Result |
|---|---|---|---|
| A zero-chroma ramp was not grey | Test asserting r = g = b failed: the neighbour search picked a tinted colour for a better luminance | Grey requests search only grey levels | Passes; neutral ramps are pure grey |
| Page overflowed at 375 px | `scrollWidth` 398 in the browser run | Grid columns `minmax(0,1fr)`, swatch `min-width:0` | Fixed; hex text is still small on a phone |
| Rule table claimed 3 steps apart was "close to 3:1" | Reading the screenshot: 2.49 | Reworded to "decoration only" | Fixed |
| Two mutants survived at first | One was an AA threshold change (4.0 for 4.5) | Added boundary tests at 4.2, 7 and 3 | One killed; one pattern had not applied and was rewritten |

## Verification results
- Oracle: all pairs in 216 ramps within [0.990, 1.007] of design contrast. Minimum measured contrast: 3.35 at distance 4, 4.55 at 5, 8.38 at 7. Reference values match.
- Vividness: engine chroma at least 0.97 of the brute-force best (mean above 1 because the brute force samples every third value) across 62 cases.
- Node: 16 of 16. Browser: 21 of 21, including real clicks, slider input, share-link reload, a hostile hash and a phone viewport.
- Mutants: 26 of 28 caught. The two survivors are equivalent: forcing the Y at or above 1 or at or below 0 to a special case is already covered by the grey fallback in quantisation.

## What was not checked
- Only Chromium; no Firefox, Safari or touch device.
- No colour-vision-deficiency simulation; contrast is not the same as distinguishability.
- Contrast was computed with WCAG 2 only. APCA gives different answers for dark and coloured pairs.
- The brute-force vividness scan used every third value of each channel and 62 cases, not the whole cube.
- Real displays, colour management and printing were not looked at.
- Nobody else has used it, so I do not know whether designers would find the ramps useful.
- Screen reader use was not tried, although swatches have labels.
