# Three Shadows

A hidden figure of cubes in an n×n×n box casts three shadows (from above, the front and the right). Rebuild any figure that casts the same three. The page tells you the fewest and most cubes that can work, how many different answers exist, and when you have matched the fewest possible.

- **Run:** open `index.html` through any static server (it uses an ES module), e.g. `python3 -m http.server`. Live: https://s1lvf1sh.github.io/daily-builds/builds/three-shadows/
- **Share:** the puzzle is in the URL hash (`#4.<top>.<front>.<side>`).
- **Test:** `node --test test/engine.test.mjs` (10 tests, about 5 s) and `NODE_PATH=$(npm root -g) node test/browser.mjs` (headless Chromium, 12 checks). `python3 test/oracle.py <seed> out.json` regenerates the oracle cases.

## How it is checked
- `test/oracle.py` is an independent brute force: for 60 small cases (n of 3 or 4, up to 16 usable cells, 17 of them impossible) it enumerates every subset and records count and minimum. The engine matches on all 60.
- The fewest-cube search for larger puzzles (branch and bound) is compared with full counting on 25 puzzles.
- Generated puzzles (n = 3, 4, 5, 12 seeds each) are re-checked: their source figure and the reported smallest answer both cast the target.
- 17 hand-made engine mutants: 16 caught, 1 equivalent (a pruning shortcut). See the journal for the full list.

## Limits
Nobody but me has used it. For 5×5×5 the answer count is shown as a floor (`100,000+`) and puzzles whose fewest-cube proof exceeds the search budget are never offered, but a pasted link can still show "about". Only Chromium was tried.
