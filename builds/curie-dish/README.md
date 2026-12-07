# Curie Dish

A dish of tiny magnets, each pointing up or down, that like to agree with their four neighbours while heat makes them flip at random (the 2-D Ising model). Drag to paint magnets, slide the temperature and the field, and watch order appear below 2.269 and melt above it. Live readouts sit beside Onsager's exact answer for an infinite grid, "Trace it" cools the dish step by step and plots what it measured against the exact curve, and a field loop shows a magnet remembering (hysteresis). Live: https://s1lvf1sh.github.io/daily-builds/builds/curie-dish/

## Run and test

```
python3 -m http.server 8123          # from the repository root
node --test test/engine.test.mjs                                   # 12 unit tests
node test/make-cases.mjs && python3 test/oracle.py test/cases.json # independent oracle
BASE=http://localhost:8123/builds/curie-dish/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
SCRATCH=<dir> python3 test/mutants.py                              # 28 mutants
```

Add `?seed=7` to the address for a repeatable start.

## How it is checked

- Oracle (Python, own code): re-implements the random generator and the Metropolis sweep and replays 72 trajectories (3 to 33 per side, four temperatures, three fields) bit for bit; enumerates every state of 3x3 and 4x4 grids (24 cases) with its own neighbour lists; recomputes Onsager's energy and magnetisation at 34 temperatures with numerical integration instead of the engine's AGM; finds Tc by bisection.
- Node tests: Boltzmann distribution over all 512 states of a 3x3 grid (total variation distance below 0.012), 4x4 Monte Carlo against exact enumeration, 32x32 against Onsager at three temperatures, zero-temperature monotonicity, wrap-around, brush, presets.
- Browser (headless Chromium): 24 checks, including every canvas pixel matching its spin, readouts equal to the engine, a painted stroke, a live trace whose low-temperature points agree with Onsager within 0.05, and a field loop that shows hysteresis. One deliberate break (swapped colours) failed the pixel check.
- 27 of 28 engine mutants killed; the survivor is an equivalent mutant.

## Not checked

Only Chromium; touch painting and the phone were checked by screenshot width only. Near Tc a 64 x 64 grid is a finite sample: the dots there disagree with the infinite-grid curve by design. Nobody has used it. Performance on slow phones is untested.
