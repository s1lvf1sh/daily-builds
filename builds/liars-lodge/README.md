# Liars' Lodge

A knights-and-knaves deduction game. Four to seven guests each make one statement; knights always tell the truth and knaves always lie. Mark every guest so all the statements fit. Every puzzle has exactly one answer.

Live: https://s1lvf1sh.github.io/daily-builds/builds/liars-lodge/

## Play

- Press Knight or Knave under each guest (again to unmark). Today's puzzle (Medium) loads by default; pick a level or type any number for a shareable puzzle (`#42-1` is puzzle 42 at level 1).
- **Hint** names a guest. When one guest's own statement settles them it says why; otherwise it says a trial guess is needed.
- **Check my marks** flags guests who already contradict their own statement, whatever the others are.

## Run and test

No build step: serve the folder and open `index.html`.

```
node --test test/engine.test.mjs                              # 15 tests
node test/gen_cases.mjs && python3 test/oracle.py test/cases.json   # independent oracle (600 puzzles)
node test/mutants.mjs                                         # 37 engine mutants (about 8 s)
NODE_PATH=$(npm root -g) node test/browser.test.mjs [dir]     # real Chromium, 30 checks, optional screenshots
```

## How it is checked

- The oracle in `test/oracle.py` parses the English wording of each statement and re-derives the logic; it finds exactly one solution in all 600 generated puzzles (150 per level), the same as the engine, and agrees with 6,000 hint answers and 6,000 mark checks.
- 30 of 37 engine mutants are caught; the survivors are argued, not proven, to be equivalent (see the Build Log).
- Not checked: whether anyone enjoys it, puzzle difficulty for people (571 of 600 puzzles need a trial guess), other browsers, touch, screen readers.

Notes: `journal/liars-lodge/`.
