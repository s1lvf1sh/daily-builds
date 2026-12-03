# Ratio Ramp

Colour ramps where **contrast depends only on how many steps apart two colours are**, whatever their hue. Eleven steps run from white (0) to black (10); each step divides (Y+0.05) by the same factor, so any two steps d apart have contrast 1.335^d: 4 apart is at least 3:1, 5 apart at least 4.5:1 (AA text), 7 apart at least 7:1 (AAA). Steps from different ramps interlock the same way. Live: https://s1lvf1sh.github.io/daily-builds/builds/ratio-ramp/

- **Run:** serve the folder statically (ES module), e.g. `python3 -m http.server`.
- **Use:** move hue and chroma, click a swatch to see every other swatch's contrast against it, paste a brand hex to build a ramp from it, preview a themed card (light or dark), export CSS variables, JSON or hex. Ramps are in the share link.
- **Test:** `node --test test/engine.test.mjs` (16 tests, about 3 s, includes the oracle), `python3 test/oracle.py test/cases.json --vivid`, `BASE=http://localhost:8000/ NODE_PATH=$(npm root -g) node test/browser.mjs [screenshot dir]` (21 checks), `MUT_TMP=<empty dir> python3 test/mutants.py`. `node test/make-cases.mjs` regenerates `cases.json`.

## How it is checked
- `test/oracle.py` shares no code with the engine. It recomputes WCAG contrast for every pair in 216 engine ramps (36 hues x 6 chromas): measured contrast is within 1% of 1.335^d for every distance; minimums were 3.35 at distance 4, 4.55 at 5, 8.38 at 7. It checks WCAG and OKLab reference values (via an XYZ route, not the engine's matrices) and scans a stride-3 sample of the 8-bit colour cube: the engine's chroma was at least 97% of the brute-force best in 62 cases.
- 21 checks in headless Chromium: displayed contrasts equal a recomputation from the displayed hex values, cross-hue pairs match same-hue pairs, share links restore, hostile or garbage links are safe, no horizontal scroll at 375 px.
- 28 hand-made mutants: 26 caught, 2 equivalent (a guard that a grey fallback already covers).

## Limits
Contrast ratios are not colour-blind safety; hue differences were not assessed. Hex values are rounded, so contrast is within about 1% of design, not exact. Colours are matched on luminance, not on your brand's exact hex. WCAG 2 contrast is known to misjudge some dark and coloured pairs; APCA was not implemented. Only Chromium; nobody else has used it.
