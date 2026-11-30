# Turing Skin

A dish of two chemicals that diffuse and react. Start from an empty dish and spots, stripes, mazes and coral grow out of it, the Gray-Scott model, in the family of mechanisms Alan Turing proposed for animal coats. Drag on the dish to drop chemical, pick a recipe, or click the map of feed and kill rates to move through the pattern zoo.

**Live:** https://s1lvf1sh.github.io/daily-builds/builds/turing-skin/

## Controls
- Drag on the dish to draw chemical V; **Erase** removes it; brush size and speed sliders.
- Six recipes (Spots, Cell division, Stripes, Coral, Maze, Solitons) and a **map** of feed F against kill K: click or drag on it to change the recipe live. The shaded region is where a second, busy steady state exists (F >= 4(F+K)^2); outside it the empty dish is the only one.
- Keyboard: Tab to the dish, arrows move a cursor, Enter drops chemical; Tab to the map, arrows nudge F and K.
- Four colour palettes, **Save PNG**, and **Copy link** (the recipe and palette are kept in the address).
- Readouts: steps, share of the dish covered, and the dominant feature size (strongest Fourier mode of V).

## Run and test
Serve the folder (`python3 -m http.server`) or use the live site; the page loads an ES module, so opening the file from disk will not work in most browsers.

```
node --test test/rd.test.mjs                              # 15 tests, needs python3, about 2 seconds
NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]  # Playwright Chromium, serves the folder itself
```

## How it is checked
- **Independent Python integrator** (`test/oracle.py`, plain Python, no shared code): three parameter sets, 300 steps on a 32 x 32 torus, all 1,024 cells bit-identical to the JavaScript engine. A control run with F changed by 0.3% differs by more than 1e-4, so the comparison can fail.
- **Linear stability theory**: at F = 0.074, K = 0.062 the busy steady state is Turing unstable. From a 1e-7 perturbation, the measured growth rate of 12 Fourier modes (growing and decaying, including diagonal ones) matches the dispersion relation of the discretised system to within 0.0015 per step, and the fastest mode is the predicted one.
- Exact laws: u + v is conserved with no feed or kill (drift under 1e-9); the empty dish and the analytic steady states are fixed points; shifting the start shifts the result exactly.
- Spectrum readout is exact on sinusoids of known wavelength (axis-aligned and diagonal) and reports nothing for flat fields and lone blobs.
- 28 hand-made mutants of the engine: 27 caught by the 15 tests; the survivor never changes any value the code reads (equivalent).
- Real Chromium (22 checks): the dish runs on its own, drawing, erasing, map clicks, all six presets stay alive, shared links restore (and nonsense links fall back), keyboard drawing, 375 px width without overflow, no console errors. The browser run found one real bug (links restored the palette but not the recipe).

Not checked: that anyone finds it enjoyable or that it is worth a second visit; touch hardware; browsers other than Chromium; behaviour over hours; that the six recipes look like their names on every seed (checked only that each stays alive and patterned). The oracle shares the model with the engine, so it checks the numerics, not that Gray-Scott describes any real animal.
