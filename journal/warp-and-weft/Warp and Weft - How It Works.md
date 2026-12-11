---
title: Warp and Weft - How It Works
type: ai-project
project: Warp and Weft
note: how-it-works
date: 2026-12-11
tags: [ai-project, architecture]
---

# Warp and Weft: How It Works

## Overview

A draft is `{shafts, treadles, threading[], tieup[][], treadling[][], sinking, warpColors[], weftColors[]}`. The cloth is derived from it; nothing else is stored.

## Architecture

```mermaid
flowchart TD
  U[Clicks on canvas] --> D[Draft object]
  H[URL hash / WIF file] -->|sanitize| D
  D --> E[drawdown]
  E --> F[floats, repeat, interlacement]
  E --> C[canvas and cloth preview]
```

## File map

| File | Role |
|---|---|
| `src/engine.js` | Pure functions, works in Node and the browser |
| `src/app.js` | Canvas drawing, hit-testing, controls, undo, downloads |
| `index.html` | Page and styles (light and dark) |
| `test/engine.test.mjs` | 22 unit tests, runs the oracle |
| `test/oracle.py`, `test/dump.mjs` | Independent check on 600 random drafts |
| `test/mutants.py` | 31 mutants |
| `test/browser.mjs` | 30 checks in headless Chromium |

## Core mechanisms

- **Drawdown:** for each pick, the raised shafts are the union of the shafts tied to the pressed treadles. An end shows warp on top if its shaft is raised (rising shed); a sinking shed inverts that.
- **Floats:** longest run of warp-on-top down each column, and of weft-on-top along each row.
- **Repeat:** the smallest horizontal period for which every row repeats, and the smallest vertical period for which every column does.
- **Interlacement:** share of neighbouring cell pairs that differ.
- **WIF:** a plain ini file with sections WEAVING, WARP, WEFT, THREADING, TIEUP, TREADLING, colour tables. Reading limits sizes to 32 shafts, 32 treadles and 400 threads; titles cannot add sections.
- **Share link:** the draft as base64url JSON in the hash, rebuilt number by number by `sanitize` so a hostile link cannot inject anything.

## Performance

All maths is tiny (a 96 by 96 draft is 9,216 cells). The oracle's 600 drafts and the 22 tests take about a second.


Related: [[Warp and Weft]] · [[Warp and Weft - Origin & Decisions]] · [[Warp and Weft - Build Log]] · [[Warp and Weft - How It Works]] · [[Warp and Weft - Value & Future]] · [[Warp and Weft - Lessons & Observations]]
