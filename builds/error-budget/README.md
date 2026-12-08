# Error Budget

Type what you measured with its uncertainty, and the formula you use. You get the answer with a correctly rounded ± (one figure, or two when the first is a 1), a ranked list of which measurement contributes most of the uncertainty, a line saying how much you would gain by measuring that one twice as well, and a check: 20,000 simulated experiments drawn as a histogram under the bell curve the formula predicts, with a warning when the two disagree (a formula that curves too much for the simple rule). Accepts `0.500 ± 0.002`, `+-`, `5%`, `12.3(4)`, exact numbers, and `[1.41, 1.43, 1.42]` readings (mean and standard error). Share link included. Live: https://s1lvf1sh.github.io/daily-builds/builds/error-budget/

## Run and test

```
python3 -m http.server 8123          # from the repository root
node --test test/engine.test.mjs                                    # 18 unit tests
node test/make-cases.mjs && python3 test/oracle.py test/cases.json test/rounding.json   # independent oracle (~20 s)
BASE=http://localhost:8123/builds/error-budget/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
SCRATCH=<dir> python3 test/mutants.py                               # 34 mutants (about 15 minutes)
```

## How it is checked

- Oracle (Python, own code): parses every formula with Python's `ast`, takes the partial derivatives by **complex-step differentiation** (a different mechanism from the engine's forward-mode dual numbers), uses `statistics.stdev` for repeated readings and `Decimal` for rounding. Compares 322 cases (22 hand-picked, 300 random formulas with random notations) on value, ±, every partial derivative and share, and the printed answer; 305 compared, 17 refused by both. It also runs its own 200,000-draw Monte Carlo for 40 cases and compares spread and mean with the page's 20,000-draw one (within 3% of spread). 1,510 further rounding cases (including carries, ties and scientific form) are checked exactly.
- Node tests: textbook rules (products add relative uncertainty in quadrature, sums add absolute, power rule), `x - x` has zero uncertainty while `x + x` is 2σ not √2σ, operator precedence, every function's derivative against a finite difference, readable errors for 9 mistakes, nonlinear flagging.
- Browser (headless Chromium): 20 checks driving the real page, including an error state, the two-figure switch, a share-link round trip at phone width, no page errors.
- Mutants: 34 of 34 killed (32 on the first run; the two survivors were the halves of the nonlinearity flag, and a test was added for each).

## Not checked

Only Chromium. Correlated measurements are not supported (the page says so). The rule is first order; the simulation assumes normal errors. Nobody other than the builder has used it, and the rounding convention (1 figure, 2 if it starts with 1) is one common convention, not the only one. Accessibility was not audited beyond keyboard focus styling.
