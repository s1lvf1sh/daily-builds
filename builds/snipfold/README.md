# Snipfold

Fold-and-cut paper snowflakes. The left pane is a sheet folded into a wedge (2 to 12 folds); click to place the corners of a cut. The right pane is the sheet unfolded, with every cut mirrored around the centre. Snipfold also tells you whether the paper holds together or falls into separate pieces (each piece is tinted a different colour), how much paper you cut away, and exports an SVG (for printing or a cutting machine) or a PNG.

Live: https://s1lvf1sh.github.io/daily-builds/builds/snipfold/

Everything runs in the browser. The folds and cuts live in the page address (`#n=6&p=...`), so "Copy link" shares a snowflake.

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/snipfold/
python3 test/oracle.py                               # regenerate test/cases.json (seeded, about 20 s)
node --test test/engine.test.mjs                     # 21 tests
node test/mutants.mjs                                # 54 engine mutants
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 31 checks in headless Chromium (Playwright)
```

## The rule

A paper disc of radius 1 is folded `n` times into a wedge of angle pi/n. A cut is a polygon inside the wedge (corners are clamped into it; a corner near a fold edge sticks to the edge, so a cut can reach the fold). After unfolding, a point of the sheet is cut if, when it is rotated and mirrored back into the wedge, it lies inside a polygon (even-odd, so a self-crossing outline leaves a hole where it overlaps itself). The sheet is scanned on a 300 x 300 grid; paper regions are labelled with 4-connectivity. A piece smaller than 0.1% of the disc is counted as a "speck" instead of a piece.

## How it is checked

- An independent Python oracle never folds a point. It builds all 2n rotated and mirrored images of each polygon with complex numbers and asks whether a pixel centre is inside any of them, then finds pieces with union-find. 300 seeded cases (n from 2 to 12, 0 to 4 polygons each, corners on fold edges included), 479,900 pixels compared, 100 within 1e-7 of an edge skipped, 0 disagreements; piece, speck, disc and cut counts agree in every case without an ambiguous pixel (138 of the 300 fall apart).
- Analytic truth: one polygon cuts 2n times its area (four polygons, n = 3, 6, 8, 12, within 0.4 percentage points). Rotation and mirror symmetry at 8,000 random points; the fold function always lands in the wedge and keeps the radius.
- 51 of 54 engine mutants killed (44 on the first run; tests added; three judged equivalent).
- Headless Chromium drives the real page: clicking and tapping corners, closing a shape, snapping to a fold edge, undo, share links, hostile addresses, changing the fold count, 375 px width, no console errors. The sheet canvas is compared with the engine at about 57,000 pixels per check, the canvas is checked for 6-fold symmetry directly, and the downloaded SVG is rendered and its paper fraction compared with the engine (86.6% against 86.9%).

## Not checked

No person has used it. Not run in Firefox or Safari. The oracle and the engine are by the same author and implement the same definition of "cut" (the one in the rule above), so they would share a wrong idea. The piece count depends on a 300 x 300 grid: a hairline bridge narrower than a pixel can be missed, so a sheet that is physically joined may be reported as separate pieces. The tinted pieces are drawn from that coarse grid and look blocky. The SVG is not union-merged, so a cutting machine will trace overlapping cut shapes twice. Cut shapes are never checked against minimum bridge widths for real paper or a laser.
