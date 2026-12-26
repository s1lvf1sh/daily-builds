# Wobble Tiles

**Note:** this is a near-repeat of [Tile Shifter](../tile-shifter/), built on 24 Nov 2026. It adds a half-turn rule, a pen and a pixel gap check, and little else.

Reshape one tile and the whole plane tiles itself with it, with no gaps and no overlaps, in the manner of Escher-style tessellations. Drag the dots on the tile's edges, then switch to Draw and paint on the tile: your drawing repeats on every copy. Save the tiling or the tile outline as SVG.

Live: https://s1lvf1sh.github.io/daily-builds/builds/wobble-tiles/

![Half-turn tiling with a wobbled tile](screenshot.png)

## Three ways to fit tiles together

- **Parallelogram:** the bottom edge is copied (slid) to the top and the left edge to the right.
- **Hexagon:** three edge shapes, each copied to the opposite edge.
- **Half-turn:** each of the four edges is its own mirror through its middle point; neighbouring copies alternate upside-down.

In every case the tile's area equals one cell of the repeating lattice, which is why there are no gaps; the page shows both numbers. If an edge is dragged so the outline crosses itself, the crossing is drawn in red and the page says the copies would overlap.

## Run and test

Open `index.html` over http (ES modules do not load from `file://` in some browsers). Arrow keys move a focused dot.

```
node --test test/engine.test.mjs                      # 15 tests, incl. comparison with the oracle
NODE_PATH=$(npm root -g) node test/browser.test.mjs   # real Chromium, 29 checks
node test/mutants.mjs                                 # engine mutants (several minutes)
node test/gen_cases.mjs && python3 -I test/oracle.py  # rebuild cases.json and expected.json (about 25 s)
```

## How it is checked

- `test/oracle.py` rebuilds each tile outline from the raw state with its own spline code, then, for 180 random tiles (60 of each type, 96 valid) and 160 random points each (28,800 points), counts how many copies contain the point using its own placement rules over a 19 x 19 window. The engine matches on every outline point (1e-9), area, crossing flag and coverage count. Every valid tile is covered exactly once at every sampled point; 51 of the 84 crossing tiles show points covered twice or never.
- Chromium renders the saved SVG of a wobbled tile of each type; no paper-coloured pixel remains. A control with copies removed shows a large gap, so the check can fail.
- Not checked: Firefox and Safari, touch drawing, tiles that touch themselves at a point, the look of the shapes to other people.
