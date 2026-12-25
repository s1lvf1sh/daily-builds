# Stipple Works

Turn a picture into a drawing made only of dots. Dots start scattered in proportion to how dark the picture is, then a weighted Lloyd relaxation moves each dot to the centre of the pixels nearest to it, which spreads them evenly like hand stippling. Open your own image (it stays in your browser), tune the number of dots, contrast and size, then save an SVG (for plotters, laser cutters, print) or a PNG.

Live: https://s1lvf1sh.github.io/daily-builds/builds/stipple-works/

![The moon sample, 2,500 dots, relaxed for 10 steps](screenshot.png)

## Use

- **Picture:** Open a picture, drop one on the drawing, or use a built-in sample (Moon, Rings, Ramp). Pictures are shrunk to 220 px on the long side; transparency is treated as white.
- **Dots:** number (50 to 4,000), contrast (gamma on darkness), dot size, size by darkness, light-on-dark, seed. Changing number, contrast, invert or seed re-scatters.
- **Relax** runs steps until the average move is below 0.02 px (or 300 steps). **One step** does a single step. The energy shown (sum of darkness weight × squared distance to the nearest dot) should only go down.
- **Save SVG / PNG** uses the paper and ink colours.

## Run and test

No build step: open `index.html` (served over http; ES modules do not load from `file://` in some browsers).

```
node --test test/engine.test.mjs                      # 13 tests incl. the oracle comparison
NODE_PATH=$(npm root -g) node test/browser.test.mjs   # real Chromium, 21 checks
node test/mutants.mjs                                 # 38 engine mutants, about 2 minutes
node test/gen_cases.mjs && python3 -I test/oracle.py  # rebuild cases.json and expected.json
```

## How it is checked

- `test/oracle.py` is a separate brute-force Python implementation (every pixel against every dot, its own copy of the random generator, luma and weights). 160 random pictures (random RGBA with transparency, circles, speckle) with 4 relaxation steps each: luma, weights, seeded start dots, every step's energy and final positions match (23 cases use integer-coordinate dots, which create many exact distance ties).
- The grid-accelerated nearest-dot search is compared pixel by pixel with a naive search on 40 random layouts, including dots outside the picture.
- Properties: energy never rises, a relaxed set is a fixed point, a dark half attracts the dots, a blank picture spreads them out, a hand-worked centroid.
- 37 of 38 engine mutants are caught; the survivor (a tighter search stop bound) only makes the search slower, not wrong.
- Not checked: whether the drawings look good to other people, Firefox or Safari, very large images, touch use.
