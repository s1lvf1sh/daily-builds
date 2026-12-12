---
title: Herbarium - How It Works
type: ai-project
project: Herbarium
note: how-it-works
date: 2026-12-12
tags: [ai-project, how-it-works]
---

# Herbarium: How It Works

## Overview

A genome is `{axiom, rules{F,X,Y}, angle, iter}`. The engine rewrites the axiom `iter` times, walks the result with a turtle, and returns stems (`[x1, y1, x2, y2, depth]`), flowers and bounds. The page draws those on canvases.

## Architecture

```mermaid
flowchart LR
  G[Genome] --> S[sanitize]
  S --> E[expand with cap]
  E --> T[turtle]
  T --> C[canvas tiles and big view]
  T --> V[SVG]
  G --> M[mutate / cross] --> G
  G --> K[codec] --> U[URL hash and localStorage shelf]
```

## File map

| File | Role |
|---|---|
| `src/engine.js` | Everything that is not drawing or the DOM; runs in Node and the browser |
| `src/app.js` | Grid, editor, shelf, animation, downloads |
| `index.html` | Layout, styles with light and dark themes |
| `test/engine.test.mjs` | 18 tests |
| `test/oracle.py`, `test/dump.mjs` | The independent check and the script that feeds it |
| `test/mutants.py` | 50 deliberate engine bugs |
| `test/browser.mjs` | The real page driven in Chromium |

## Core mechanisms

- **Rewriting:** every letter is replaced at once; a letter without a rule stays. If the next string would pass 20,000 symbols, growth stops and the page says how many generations were grown.
- **Turtle:** starts at the origin heading up; `+` turns clockwise, `-` anticlockwise; `[` pushes position, heading and depth, `]` pops. Stem width and colour come from depth.
- **Sanitiser:** upper-cases, keeps legal letters, drops a `]` with nothing open, and stops once the string, closed up, would pass its limit. Angles are rounded to half degrees and clamped to 1 to 179, generations to 1 to 8.
- **Mutation:** one to three small edits (insert, delete, replace, flip a turn, wrap a stretch in a branch, nudge the angle by up to 8 degrees, change the generations by one), repaired by the sanitiser, retried up to 40 times until the child is different and viable (4 to 15,000 stems with at least one branch).
- **Crossing:** each rule, the start and the angle come from one parent or the other; then half the time one mutation.
- **Seeded randomness:** `mulberry32`, so a seed always gives the same children.

## Data and formats

Codec: `axiom|F rule|X rule|Y rule|angle|generations`, URL-encoded in the page hash and stored as a JSON array of such strings in `localStorage` (`herbarium.v1`, at most 48). Anything that does not decode is dropped on read.

## Performance

Growing 1,000 tile-sized plants is instant; 20 seeds of breed plus cross ran in 42 ms. A plant at the cap (20,000 symbols) redraws on every keystroke without a visible lag in headless Chromium; I did not measure frame times.
