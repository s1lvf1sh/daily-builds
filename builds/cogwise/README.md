# Cogwise

Type the ratio you need and the gears you have, and Cogwise searches every combination of one, two or three gear stages and lists the trains whose tooth counts come closest. Pick one and watch it turn, with every gear drawn from its real tooth count so you can see the meshing and the speeds.

Live: https://s1lvf1sh.github.io/daily-builds/builds/cogwise/

Made for clock and orrery builders, model makers, lathe change-gear users (cutting a thread pitch) and anyone who has to turn "I need 1 : 12.7" into tooth counts.

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/cogwise/
node --test test/engine.test.mjs                    # 18 unit tests
python3 test/oracle.py 600                          # independent brute-force oracle (needs node), about 1 minute
python3 test/mutants.py                             # 43 engine mutants, several minutes
NODE_PATH=$(npm root -g) node test/browser.mjs      # 39 checks in headless Chromium (Playwright)
```

Add `?still` to the page address to stop the automatic turning.

## How to use it

- **Target**: output turns per input turn. A decimal (`3.14159`), a fraction (`22/7`) or a ratio (`1:12`). It is turned into an exact fraction, so `0.1` really is 1/10.
- **Gears you can use**: tooth counts and ranges, for example `20-60, 72, 80-90`. Each tooth count may be used as often as you like.
- **Most stages**: a stage is a driver gear meshing a driven gear. A driven gear and the next driver share a shaft (a compound train). Three stages need a smaller tooth set (see below).
- **Equal centre distance**: only two-stage trains whose two stages have the same centre distance, so the input and output shafts line up (a reverted train, as in a clock's motion work).

## How it is checked

- **Oracle** (`test/oracle.py`): plain Python with `Fraction`. It enumerates every train of gear pairs (every ordered pair for each stage, including 2 and 3 stages), groups them by exact reduced overall ratio, ranks by exact error and compares the engine's top list, tooth totals and stage tables. It covers random targets (decimals, fractions, colons), tooth ranges and scattered lists, 1 to 3 stages, list lengths 1 to 15 and equal-centre-distance mode.
- **Mutants**: deliberate engine bugs; unit tests plus a short oracle run must catch each.
- **Browser**: 39 checks driving the real page in headless Chromium. The meshing is checked from the drawing only: it reads the translate and rotate transforms and tooth counts back from the SVG and tests that, at 18 angles on 1, 2 and 3 stage trains, every pair of touching gears has a tooth of one facing a gap of the other. It also checks the rendered speed ratios, selection, the link round trip, all presets, bad input, markup inertness, reduced motion and no overflow at 375 and 320 px.

## Rules the engine follows

- A stage ratio is driver teeth / driven teeth; the train ratio is the product. Output turns per input turn = that product.
- Stage ratios are reduced fractions; where several pairs give the same fraction (20/40, 30/60) the one with the fewest teeth is kept. A pair with equal gears (ratio 1) is never used as a stage.
- Results are distinct overall ratios, ranked by exact error (integer arithmetic on the target fraction), then fewer stages, then fewer teeth, then the text of the train. At most 12 are shown.
- Search: one stage by scan; two stages by binary search of the sorted stage ratios for the partner each ratio needs; three stages by sorting all pairs of ratios and binary searching for the third. Scans stop once the error is worse than the 12th best.
- Three stages are only searched when the number of distinct stage ratios squared is at most 2.2 million (about 1,480 ratios, roughly 45 different gear sizes).
- Tooth counts must be 6 to 400, with 2 to 120 different values. Targets must be between 0.0001 and 10000.

## Not checked

- Nobody has used it for a real build. The picture is judged by eye and by the mesh test, not by a machine builder.
- The gears are idealised: module 1, trapezoid teeth, no pressure angle, no backlash, no check that stages collide or that a shaft can really carry two gears at those sizes, and no check of strength.
- Each tooth count may be reused any number of times, so a change-gear set where you own one gear of each size can be asked for a train that needs two of the same.
- Only Chromium was driven. Three-stage search time on a slow phone was not measured (about 150 ms on the test machine for 37 gear sizes).
