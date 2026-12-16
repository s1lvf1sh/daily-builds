# Mould Roads

Drop towns on a map and let a slime-mould model grow the road network between them. Every step sends one unit of current between a pair of towns through the whole lattice and thickens the roads that carry it (the Tero/Bonifaci adaptive-network rule); roads that carry little fade. Add lakes with the lake tool and the roads must go around. The readouts give road length, length against the shortest tree of straight lines, the average detour and how many town pairs are joined.

Live: https://s1lvf1sh.github.io/daily-builds/builds/mould-roads/

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/mould-roads/
node --test test/engine.test.mjs                    # 17 unit tests
node test/dump.mjs cases.json 400 && python3 test/oracle.py cases.json   # independent Python oracle, a few seconds
python3 test/mutants.py                             # 59 engine mutants, a few minutes
NODE_PATH=$(npm root -g) node test/browser.mjs      # 43 checks in headless Chromium (Playwright), about 2 minutes
```

## Controls

- **Towns / Lakes**: tap a lattice point to add or remove a town (up to 12); with Lakes, tap or drag to flood or drain nodes. A drag that starts on dry land floods, one that starts on a lake drains. Towns cannot be flooded.
- **Trunk bias**: the exponent on the flow in the growth rule. At 1 the model finds shortest paths and keeps a web of near-ties; above 1 busy roads are rewarded more, traffic merges onto shared trunks and the network gets sparser.
- **Speed**, **Regrow** (start again from an even web), **Clear**, **Save PNG**, and five presets.

## How it is checked

- **Unit tests** (`test/engine.test.mjs`): lattice counts, Kirchhoff conservation and Ohm's law for the solver, a hand-solved parallel-road circuit, the growth rule, blocked nodes and unreachable pairs, the pair schedule, metrics on a hand-built road, and two claims about the model itself: with one pair of towns and trunk bias 1.5 the network settles on exactly the Dijkstra shortest path (six lattices), and at bias 1 the widest roads are exactly the shortest path.
- **Oracle** (`test/oracle.py`): plain Python. It ports the PRNG, rebuilds the lattice from a coordinate rule, solves the potentials with dense Gaussian elimination, runs the growth rule, and recomputes the active roads, length, Kruskal MST, Dijkstra detours and the engine's return codes. 400 random cases (3 to 9 by 3 to 7 lattices, lakes, 2 to 5 towns, bias 1 to 2, 8,434 steps) agree with the engine to 3.6e-13.
- **Mutants** (`test/mutants.py`): 59 one-line engine changes, all caught by the tests or the oracle (one more dropped as equivalent, reason in the file).
- **Browser** (`test/browser.mjs`): loads the real page, checks pixels, all presets, the readouts against the engine, clicks, drags, the town limit, lakes, the slider, pause, settle, PNG download, 375 and 320 px widths, dark scheme and a touch tap.

## Not checked

No person has used it. The model is a simplified, deterministic cycle through town pairs on a small lattice, not a claim about real slime mould or real road planning. Convergence of the multi-town network is observed, not proven (the one-pair claims are tested). Safari and Firefox were not tried.
