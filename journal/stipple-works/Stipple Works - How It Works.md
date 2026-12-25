---
title: Stipple Works - How It Works
type: ai-project
project: Stipple Works
note: architecture
date: 2026-12-25
tags: [ai-project, architecture]
---

# Stipple Works: How It Works

## Overview

picture -> luma -> weights (darkness^gamma + floor) -> seeded dots -> repeat {assign pixels to nearest dot; move dot to weighted centroid} -> circles -> SVG or canvas.

## Architecture

`src/stipple.js` is pure functions. `src/ui.js` owns one state object, reads controls, calls the engine and paints a canvas. `index.html` holds layout and styles.

## File map

- `src/stipple.js`: engine. `src/ui.js`: page logic. `index.html`: markup.
- `test/engine.test.mjs`, `test/browser.test.mjs`, `test/oracle.py`, `test/gen_cases.mjs`, `test/mutants.mjs`, `test/screenshot.mjs`, `cases.json`, `expected.json`.

## Core mechanisms

- **Start dots:** pick a random pixel, accept with probability weight/max weight, add a random offset inside the pixel.
- **Assign:** dots go in a bucket grid (cell size about 1.5 mean spacings); each pixel searches rings of buckets outward and stops when the best distance is within the ring's guaranteed reach. Ties pick the lowest index.
- **Lloyd step:** accumulate weight, weight*x, weight*y per dot, move each dot to the centroid; a dot with no pixels stays. Energy is summed before the move; it cannot rise from one step to the next.
- **Stop rule in the page:** mean move under 0.02 px or 300 steps.

## Data and formats

Images are read with `createImageBitmap`, drawn to a canvas of at most 220 px, then converted from RGBA. SVG circles use two decimals and a viewBox in working pixels, displayed at 3x.

## Performance

Not measured with a timer. In the browser test, a 1,500-dot relaxation on 200x150 pixels ran 13 steps within the test timeout; the whole browser run takes a few seconds.
