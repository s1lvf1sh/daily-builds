# Warp and Weft

A small editor for weaving drafts. Click the threading (which shaft each warp thread rides), the tie-up (which shafts each treadle lifts) and the treadling (which treadle is pressed on each pick) and the woven cloth appears. Seven presets, rising or sinking shed, colour strips, mirror buttons, longest-float warnings, repeat finder, WIF save and open, share link, PNG of the cloth. Live: https://s1lvf1sh.github.io/daily-builds/builds/warp-and-weft/

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/warp-and-weft/
node --test test/engine.test.mjs                    # 22 tests, one runs the Python oracle
python3 test/oracle.py                              # the oracle alone (600 random drafts)
python3 test/mutants.py                             # 31 mutants
NODE_PATH=$(npm root -g) node test/browser.mjs      # 30 checks in headless Chromium (BASE=url for the live page)
```

## How it is checked

- Oracle (Python): cloth as a boolean matrix product, floats with `itertools.groupby`, repeats from their definition, interlacements by XOR; WIF files written by the engine are parsed with `configparser`, and WIF files written by Python are read by the engine; all agree on 600 seeded random drafts.
- Node tests: hand-derived plain weave, twill and satin pictures, sinking-shed inversion, multi-treadle picks, float counts, repeats of every preset, WIF and share-link round trips, hostile input.
- Mutants: 31 of 31 killed (25 of 31 on the first full run; tests added for the rest).
- Browser: real clicks and drags, every opening drawdown pixel against the engine, undo, resize, share link, WIF download and open, a junk file, phone widths, dark mode.

## Not checked

No weaver has used it. No real weaving program has opened an exported WIF; the format subset is my reading of it. Only Chromium. Clipboard contents and the PNG were not inspected. The oracle shares an author and a spec with the engine.
