---
title: Projection Fit - How It Works
type: ai-project
project: Projection Fit
note: how-it-works
date: 2026-12-05
tags: [ai-project, architecture]
---

# Projection Fit: How It Works

## Overview

Each projection is a function from (longitude from the central meridian, latitude) on a unit sphere to (x, y). The engine never needs a derivative formula: it differentiates the function numerically and reads the distortion off the result.

## Architecture

```mermaid
flowchart TD
  R[Box: west south east north] --> P[Params: centre, standard parallels]
  R --> S[13x13 sample grid, area weights]
  P --> J[Numerical Jacobian per sample]
  S --> J
  J --> M[Two stretches a and b, angle, area]
  M --> C[Shape, area, distance, balanced]
  C --> K[Ranking table]
  K --> V[Map, Tissot circles, sentence]
```

## File map

| File | Role |
|---|---|
| `index.html` | Page, styles, light and dark theme |
| `src/proj.js` | Projections, distortion, scoring, ranking, presets (no DOM) |
| `src/land.js` | Coarse hand-typed coastlines |
| `src/app.js` | Controls, table, link state, canvas drawing |
| `test/engine.test.mjs` | 14 unit tests |
| `test/oracle.py`, `test/make-cases.mjs`, `test/cases.json` | Independent oracle and its data (about 180 KB) |
| `test/browser.mjs` | Headless Chromium checks |
| `test/mutants.py` | 26 mutants |

## Core mechanisms

- **Local distortion.** At a point, the matrix J of the map relative to the sphere has two singular values a >= b: the largest and smallest stretch. J is built from central differences in latitude and in longitude divided by cos(latitude). Area scale is a times b; the largest angle bend is 2 asin((a - b)/(a + b)).
- **Scale-free scoring.** Over the grid (weights are cos latitude, the true area of each cell), shape is the rms of ln(a/b); area is the weighted standard deviation of ln(a b); distance is the rms of ln a and ln b about their common weighted mean. Balanced is the root of the sum of the three squares. Removing the mean means a map drawn twice as big scores the same.
- **Centring and parameters.** The central meridian and latitude are the middle of the box; conic standard parallels sit one sixth in from the box edges. A box with east less than west crosses 180 degrees.
- **Availability.** A forward function returns null where it cannot work (Mercator past 85 degrees, a cone with |n| under 0.12, a point more than about 170 degrees from an azimuthal centre). One null at any sample makes the projection unavailable.
- **Transverse Mercator** is Mercator applied after turning the globe so the central meridian becomes the equator.
- **Tissot circles.** 24 points of a true spherical circle of radius 0.22 grid steps are found with the great-circle destination formula and projected, so the drawing is independent of the scoring.

## Data and formats

State lives in the link: `#west,south,east,north,criterion,projection`. No storage, no network.

## Performance

Scoring 16 projections over 169 samples takes a few milliseconds (four function calls per sample for the Jacobian). The map draws about 600 circle points and a few thousand line segments. The 54-region oracle takes about 6 s in plain Python.

Related: [[Projection Fit]] · [[Projection Fit - Origin & Decisions]]
