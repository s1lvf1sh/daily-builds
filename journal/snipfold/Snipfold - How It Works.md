---
title: Snipfold - How It Works
type: ai-project
project: Snipfold
note: how-it-works
date: 2026-12-19
tags: [ai-project, architecture]
---

# Snipfold: How It Works

## Overview

An engine (`src/snip.js`, no DOM) holds the geometry and analysis; a page script (`src/ui.js`) draws two canvases and edits the list of polygons. The page address mirrors the state.

## Architecture

```mermaid
flowchart TD
  A[clicks in the wedge pane] --> B[state: n and polygons]
  B --> C[address hash]
  B --> D[draw wedge]
  B --> E[draw sheet: 2n copies of each polygon]
  B --> F[analyse: raster, flood fill]
  F --> G[verdict, cut %, piece tint]
  B --> H[SVG and PNG export]
```

## File map

| File | Role |
|---|---|
| `src/snip.js` | fold, point test, raster, pieces, SVG, share format, surprise |
| `src/ui.js` | two canvases, clicking and touch, undo, share, export |
| `index.html` | layout, light and dark colours |
| `test/oracle.py` | independent oracle, writes `cases.json` |
| `test/engine.test.mjs`, `test/mutants.mjs`, `test/browser.test.mjs` | the checks |

## Core mechanisms

- **Fold:** the angle is reduced modulo 2pi/n, and anything past half a sector is mirrored, so every point lands in `[0, pi/n]` with its radius unchanged.
- **Cut test:** the folded point is tested against every polygon with an even-odd ray. Corners are clamped into the wedge when drawn, which is what makes "folded point in polygon" the same as "point in any of the 2n copies".
- **Pieces:** 4-connected labelling with an explicit stack. Pieces under 0.1% of the disc are specks.
- **Display:** copies are drawn as vector polygons with `destination-out`, so the paper is transparent where cut; tinting is composited from the analysis grid.
- **SVG:** a black disc with white shapes for every image, even-odd, with a thin white stroke to hide seams where adjacent images touch.

## Data and formats

`#n=6&p=x,y;x,y;x,y|x,y;...` with three decimals. The decoder accepts digits, signs, dots, `e`, commas, semicolons and bars only, limits 2 to 12 folds, 40 shapes and 60 corners, and clamps corners into the wedge. Anything else returns null and the default example is used.

## Performance

Analysis is about 90,000 pixels times the folds test, run on every edit. Not benchmarked beyond the test suite, where 300 oracle cases of 1,600 pixels run in under a second in Node.

Related: [[Snipfold]] · [[Snipfold - Origin & Decisions]]
