# Butterfly Pendulums

A fan of double pendulums released a hair apart that flies apart within seconds, a log chart of how fast the gap grows, and a map of start angles (coloured by time until an arm first flips over the top) that you click to choose where the fan starts. Static page, no dependencies. Live: https://s1lvf1sh.github.io/daily-builds/builds/butterfly-pendulums/

## Run and test

```
python3 -m http.server 8124                          # from the repository root, then open /builds/butterfly-pendulums/
node --test test/engine.test.mjs                     # 16 tests against oracle.json
python3 test/oracle.py                               # regenerate oracle.json (about 20 s)
python3 test/mutants.py                              # 27 engine mutants (about 20 s)
NODE_PATH=$(npm root -g) node test/browser.mjs       # 15 checks in headless Chromium (BASE=url for another host)
```

## How it is checked

- Oracle (Python): the same physics in Hamiltonian form with a 10x smaller RK4 step and its own flip detector. 60 trajectories, 20 pair separations, a 24 x 24 flip map, the small-angle normal-mode periods and a replay of the page's growth readout.
- Node tests: oracle agreement, energy conservation, normal modes, flip-time definition, helpers.
- Mutants: 27 of 27 killed (20 on the first run; six tests added for the seven survivors).
- Browser: map pixels against flip colours, click-to-start, growth readout within 1% of the oracle, animation, pause, no overflow at 375 and 320 px.

## Not checked

Only Chromium. Mouse only, no touch. The page script is not mutated. The page's map step (0.01) is not the step compared to the oracle (0.005). Frame rate on slow devices is unmeasured. The model is idealised (no friction). Nobody else has used it.
