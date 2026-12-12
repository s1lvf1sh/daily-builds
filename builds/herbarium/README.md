# Herbarium

Imaginary plants grown from tiny rewriting rules (L-systems). The page shows twelve plants. Click one: it stays as the parent and eleven mutated children appear. Edit its genome by hand and it redraws as you type, press the ones you like into a herbarium (kept in your browser), cross a pressed plant with the one on screen, watch a plant grow, save it as SVG, or copy a link. Live: https://s1lvf1sh.github.io/daily-builds/builds/herbarium/

A genome is a start string, rules for F, X and Y, a turn angle and a number of generations. F draws a stem, + and - turn, [ and ] open and close a side branch, L is a flower, X and Y draw nothing but can grow.

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/herbarium/
node --test test/engine.test.mjs                    # 18 tests, one runs the Python oracle
python3 test/oracle.py 500                          # the oracle alone
python3 test/mutants.py                             # 50 mutants (a few minutes)
NODE_PATH=$(npm root -g) node test/browser.mjs      # 31 checks in headless Chromium (BASE=url for the live page)
```

## How it is checked

- Oracle (Python): rewrites with a string join, walks the turtle with complex numbers, sanitises with a different algorithm, and compares 503 genomes (strings, every segment and flower, bounds, depth), 600 hostile strings, and 300 bred and crossed children (legal, different from the parent, viable by its own derivation). SVG files are parsed as XML and counted.
- Node tests: hand-derived cases (a doubling stem, turn directions, branch return, Heighway dragon 2^n, Koch island closes, the symbol cap), sanitising, codec, mutation, crossing, SVG.
- Mutants: 50 of 50 killed. On the first full run 38 of 49 were; I added tests for the rest. One more mutant (a flower counted in the bounds) is equivalent: a flower sits where a stem already ended, so it was removed from the list.
- Browser: real clicks, typing, reload, share link, SVG download equals the engine's, animation, 320 and 375 px widths, dark mode, keyboard, corrupt storage.

## Not checked

No person has used it. I did not measure whether the bred plants are good-looking, only looked at screenshots. Only Chromium. The clipboard copy, touch input and the rendered SVG in other programs were not tested. The oracle shares an author and a spec with the engine.
