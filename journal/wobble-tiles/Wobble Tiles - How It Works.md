---
title: Wobble Tiles - How It Works
type: ai-project
project: Wobble Tiles
note: how-it-works
date: 2026-12-26
tags: [ai-project, how-it-works]
---

# Wobble Tiles: How It Works

## Files

- `src/tiles.js`: engine, no DOM.
- `src/ui.js`: SVG editor, pen, controls, share link.
- `index.html`: layout and style.
- `test/`: engine tests, Python oracle with generated cases, browser test, mutants, screenshot script.

## Mechanism

A state is a type, corner vectors and edge offsets. An edge from A to B with m offsets has control points at A, then A + (B-A)t + offset for t = k/(m+1), then B, sampled by a uniform Catmull-Rom spline at 8 samples per segment.

- **Parallelogram:** corners 0, u, u+v, v. Bottom edge offsets B appear again on top (baseline shifted by v, so the sampled points are exactly shifted); left offsets L on the right.
- **Hexagon:** corners built from vectors e1, e2, e3 so opposite edges are parallel and equal. The lattice is e2+e3 and e1+e2. Three offset lists, each used twice.
- **Half-turn:** each edge has two free offsets; the full five are [d0, d1, 0, -d1, -d0], which is point symmetry about the edge middle. Copies at lattice cell (i, j) are turned half a turn about the cell centre when i+j is odd.

Area comes from the shoelace formula and equals the lattice cell for any offsets (even crossing ones), which the page shows. Crossings are proper segment intersections between non-adjacent sampled segments (O(n^2), 128 to 192 points). Copy placement inverts the lattice to find which cells touch the view. The plane view draws one shared tile group (outline plus clipped strokes) with a `use` per copy, coloured by a tint index.

The link is base64 JSON of rounded numbers; loading validates type, counts, ranges (within 2000), stroke colours and a minimum cell area, and falls back to the default tile.

## Performance

Not measured; 25 copies at default, a few hundred at most. A drag redraws everything and was smooth in the headless run (not timed).
