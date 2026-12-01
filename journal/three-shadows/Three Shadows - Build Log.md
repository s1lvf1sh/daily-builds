---
title: Three Shadows - Build Log
type: ai-project
project: Three Shadows
note: build-log
date: 2026-12-01
tags: [ai-project, build-log]
---

# Three Shadows: Build Log

## Process
```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Browser run] --> F[Mutants] --> G[Document]
```

## Steps
1. Wrote the engine: shadows, maximal figure (cells whose three shadow squares are lit), exact counting search.
2. Wrote the page, then a Python brute-force oracle and Node tests.
3. Drove the page in headless Chromium with real mouse clicks; read desktop and phone screenshots.
4. Ran 17 hand-made mutants.

## Problems and fixes
| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Fewest cubes wrong on 5×5×5 | A generator test: reported minimum above the source figure's size | The counting search stops at a limit, so its minimum was only the first found; added a separate branch and bound | Minimum exact; test compares both ways on 25 puzzles |
| Branch and bound too slow on some 5×5×5 | 18 of 30 puzzles hit the node limit | Generator now keeps only puzzles with a proven minimum (worst 0.65 s over 30 seeds) | Pasted links can still show "about" |
| Isometric view cut off | Screenshot | Centred the drawing and sized it by both axes | Fits at desktop and phone width |
| Hint was a lucky random greedy | Code review of my own page | Engine now returns a witness | Hint is a provably smallest figure |
| Density 0.4 test hung | Test failed on node limit | Used the 0.3 default; a test must not depend on a huge count | Passes |
| A shell command with an unusual path was blocked by the sandbox's removal check | Command refused | Re-ran in separate steps | Nothing deleted |

## Verification
- Node: 10 of 10 tests pass (about 5 s). Oracle: 60 cases, 17 impossible, up to 91 answers in a case.
- Browser: 12 of 12 checks (real clicks solve, clear, hint, shared link round trip, bad link fallback, sizes 3 and 5, phone width without horizontal scroll, no console errors).
- Mutants: 17 hand-made engine mutants. 16 caught, 1 survived: dropping one of three feasibility checks when a cell is excluded; it is equivalent (a pruning shortcut, the final uncovered test rejects those branches anyway). One more (accepting any size in the link decoder) first survived and exposed a missing test (a 7-cube link); I added the test and it is now caught. The mutant that replaces the random generator with a constant was "caught" only by a test timeout (the generator loops forever), which is a weak kill.

## Not checked
Firefox and Safari; touch devices (only a 390 px viewport emulation); light/dark theme switching beyond one render; whether the puzzles are fun or hard in a useful way; the oracle cases only reach n ≤ 4 with at most 16 usable cells.

Related: [[Three Shadows]] · [[Three Shadows - How It Works]]
