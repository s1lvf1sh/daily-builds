---
title: Wobble Tiles - Lessons & Observations
type: ai-project
project: Wobble Tiles
note: lessons
date: 2026-12-26
tags: [ai-project, lessons]
---

# Wobble Tiles: Lessons & Observations

## Surprises

- Counting how many copies cover a random point is a direct, assumption-light check for "tiles the plane". Of the crossing tiles, 51 of 84 showed points covered twice or never in the sample; a self-crossing tile sometimes still covers each sampled point once, so overlap detection needs the crossing test, not only coverage.
- The hand-written expectations were wrong again (sample counts, a colour value), while the engine and oracle agreed. Work values out before asserting.
- A rendered-pixel gap test in the real browser is easy: draw the saved SVG to a canvas and count background pixels, with a control that removes copies.

## What carries over

- When one object has several constraints, build it so the constraint holds by construction (shared offsets) and test the property end to end.
- Mutation survivors are often equivalent through zero orientation, parity or zero matrix entries; reason about each before adding tests.

## Open questions

- Does a first-time visitor find the dots and understand the dashed twins?
- Is drawing on the tile fun enough to keep going?
