---
title: Ratio Ramp - How It Works
type: ai-project
project: Ratio Ramp
note: how-it-works
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp: How It Works

## Overview
A ramp is a list of 11 colours. Their target luminances come from one formula; hue and chroma are fitted around them.

## Architecture
```mermaid
flowchart TD
  E[src/engine.js: colour maths, makeRamp, stepOf, codec] --> A[src/app.js: ladders, preview, export]
  A --> H[index.html]
  E --> T[test/engine.test.mjs]
  O[test/oracle.py: contrast, reference values, brute-force vividness] --> T
  B[test/browser.mjs: Chromium] --> H
```

## Mechanisms
- **Targets:** Y_k = 1.05 / r^k − 0.05 with r = 21^(1/10), so (Y_k+0.05) shrinks by r each step, Y_0 = 1 and Y_10 = 0. The contrast of steps i and j is exactly r^|i−j|.
- **Fitting a colour:** at fixed OKLCH hue, bisect lightness L until the luminance equals the target, with chroma at each L capped by `maxChroma`, itself found by bisection on the sRGB gamut test.
- **Quantising:** take the 27 neighbours of the rounded 8-bit colour and keep the lowest cost: 20 times the log luminance error plus the OKLab distance from the ideal. A request of chroma 0 only tries greys.
- **Where a colour falls:** `stepOf` converts a hex's luminance to a fractional step, so a brand colour can be placed on the ladder.
- **Share:** name, hue, chroma times 1000 per ramp, joined by `~` in the URL hash. Decoding rejects out-of-range numbers, keeps at most 8 ramps and strips names to letters, digits and hyphens.
- **Page:** the reference swatch is any clicked swatch; every other swatch shows measured contrast from its hex and a badge. The preview is built with DOM text only.

## Files
`index.html`, `src/engine.js` (pure; Node and browser), `src/app.js`, `test/` (engine tests, oracle, a 77 KB cases file, browser script, mutant runner).

## Performance
Building a ramp takes a few milliseconds; sliders rebuild all ramps on each input event without visible lag. The engine tests take about 3 s including the oracle.
