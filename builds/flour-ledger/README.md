# Flour Ledger

Write a dough as baker's percentages (every ingredient as a share of the flour), say how much to make (total dough, number of pieces with a scaling loss, or weight of flour), and get a cook sheet in grams in which every list adds up exactly to the batch weight. It can split out a preferment or starter (poolish, biga, levain), so you get one list for the preferment and one for the final dough with its own hydration. You can paste a recipe weighed in grams, kilograms, ounces or pounds (millilitres for water) and it works out the percentages; a starter line becomes the preferment. It also finds the mixing-water temperature for a target dough temperature. The cook sheet prints on one page, copies as text, and the formula lives in the page address so a link shares it.

Live: https://s1lvf1sh.github.io/daily-builds/builds/flour-ledger/

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/flour-ledger/
python3 test/oracle.py                               # regenerate test/cases.json and test/expected.json (seeded, under a second)
node --test test/engine.test.mjs                     # 26 tests, including the oracle comparison
node test/mutants.mjs                                # 77 engine mutants (about 4 minutes)
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 34 checks in headless Chromium (Playwright)
```

## Choices worth knowing

- **Rounding keeps the lists honest.** Amounts are rounded to 1 g (or 0.1 g) by the largest-remainder method so the rounded lines add up to the batch total exactly. A line that moves by more than 2% (a few grams of yeast) is flagged, with a hint to use 0.1 g.
- **A preferment takes the same flour blend as the dough.** Its flour is spread over your flours in their shares. A starter in a pasted recipe is split into flour and water by its hydration (100% unless the line says, for example, `(75% hydration)`), and its flour is taken to be your blend.
- **Weights only.** Cups and spoons are refused with a reason, because their weight depends on the ingredient. Millilitres are read only for water.
- **Water temperature** uses the common desired-dough-temperature rule (3 times the target minus room, flour and mixer warming; 4 times with a preferment, also subtracting its temperature), in degrees Celsius.

## How it is checked

- An independent oracle in Python with exact fractions: 600 seeded formulas (one to three flours, extras, 327 with a preferment, three amount modes) give 6,593 amounts equal to the engine's (1e-9 relative).
- Rounding is checked by brute force: for 1,814 lists the engine's rounded lines add up to the right whole number of grams and have the least possible squared error over every floor-or-ceiling choice. The largest move of any line was 0.95 of a grid step.
- 300 written recipes (mixed units, 104 with a starter) read back to the exact percentages.
- 77 of 77 engine mutants caught (an earlier run, before ten tests were added for survivors, caught 67, and one redundant check was removed). Some mutants are "caught" by a test that times out.
- Headless Chromium drives the real page: 34 checks, including the page's numbers equalling the engine's, every column adding up, pasted recipes, bad lines, hostile names and links, clipboard, a one-page print-out, 375 px width and dark mode.

## Not checked

No baker has used it. The preferment and water-temperature rules are common conventions, retyped in the tests rather than checked against an outside source. Hydration limits of real flours and whether a finished loaf is good are outside what it knows. Only Chromium. A real printer, a screen reader and touch input were not tried.
