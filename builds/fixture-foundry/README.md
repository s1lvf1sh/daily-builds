# Fixture Foundry

Type your teams, one per line. **League** mode builds a round-robin (everyone plays everyone, optionally home and away) with the fewest possible home/away streaks; **Knockout** mode builds a seeded bracket with byes for the top seeds. Export CSV, print, or copy a link that holds your teams. Live: https://s1lvf1sh.github.io/daily-builds/builds/fixture-foundry/

## Run and test

```
python3 -m http.server 8123          # from the repository root
node --test test/engine.test.mjs                                   # 17 unit tests
node test/make-cases.mjs && python3 test/oracle.py test/cases.json # independent oracle
BASE=http://localhost:8123/builds/fixture-foundry/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
SCRATCH=<dir> python3 test/mutants.py                              # 18 mutants
```

## How it is checked

- Oracle (Python, own code): 62 schedules (2 to 32 teams, single and double) and 63 brackets (2 to 64 teams) are rechecked: every pair once, nobody twice in a round, rests, breaks recomputed from the games, seed sums, byes to top seeds, seeds 1 and 2 meeting only in the final. Brute force over all home/away assignments confirms the minimum breaks for 3, 4, 5 and 6 teams (the engine's pairing), and over every possible schedule for 4 teams.
- Browser (headless Chromium): 20 checks, including CSV byte-identical to the engine and 375 px width.
- 18 of 18 mutants killed (three only after I added tests for them).

## Not checked

For even n the engine's n - 2 breaks equals the known minimum (de Werra, from memory); I confirmed minimality by brute force only for 4 and 6 teams. Nobody has used it. Only Chromium; printing and the clipboard were not exercised. Breaks ignore rest rounds. Home-and-away lists may have breaks where the two halves meet.
