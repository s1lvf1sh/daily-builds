# Prism Path

A laser-and-mirror puzzle with one level per day. A lamp fires a beam; you place a limited number of mirrors so that it lights every ring. The number of mirrors you get is the true minimum for that level, proved by an exact solver, so the puzzle never has a spare mirror and never has no answer.

Live: https://s1lvf1sh.github.io/daily-builds/builds/prism-path/

## Play

- Click a dark square to place a `/` mirror, again for `\`, again to remove it. Arrow keys, Space and Backspace also work.
- Dashed blue pieces are half mirrors: the beam carries on and also bounces.
- Today's level comes from the date (YYYYMMDD). Any number is a level (`#7`), and the link is shareable: the same number is the same puzzle everywhere.
- Hint marks one square of a real solution. Show solution places it (it does not count toward the streak).

## Run and test

No build step: open `index.html`.

```
node --test test/engine.test.mjs                                  # 11 tests, incl. oracle comparison
NODE_PATH=$(npm root -g) node test/browser.test.mjs               # real Chromium, 18 checks
node test/mutants.mjs                                             # 37 engine mutants
node test/gen_cases.mjs && python3 -I test/oracle.py test/cases.json test/expected.json   # rebuild oracle answers
```

## How it is checked

- `test/oracle.py` is a separate Python implementation (vector reflection, a fixed-point sweep over every cell and direction, and a solver that tries every placement on every empty cell). 600 random boards give identical lit cells; 250 small boards give identical minimum mirror counts.
- Generated levels (60 seeds) are checked: solvable, budget equals the solver's minimum, and one fewer mirror has no solution.
- 18 checks drive the page in headless Chromium, including clicking the solver's answer to win.
- Mutation testing breaks the engine 37 ways and requires the tests to fail each time.

Not checked: any person playing it, whether levels are fun or too hard, other browsers, touch devices, sound (there is none).
