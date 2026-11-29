# Perihelion

A gravity-slingshot puzzle. Pull back from the launch dot and let go; blue wells (and a moon on some levels) bend the shot. Land inside the green ring. Touching a body or leaving the board loses the shot. Levels are numbered, endless and identical for everyone; each was generated from its number and searched, so a solution is known to exist, and aiming straight at the ring never wins.

**Live:** https://s1lvf1sh.github.io/daily-builds/builds/perihelion/

## Controls
- Drag away from the launch dot and release (farther pull = faster shot). A dotted line previews the first stretch.
- Keyboard: focus the board, arrows aim and set power, Enter fires.
- Buttons: previous/next level, today's level (from the UTC date), show one solution, clear trails. Best shot count per level is kept in localStorage.

## Run and test
Serve the folder (`python3 -m http.server`) or use the live site; the page loads an ES module, so opening the file from disk will not work in most browsers.

```
node --test test/orbit.test.mjs                          # needs python3; about 2 minutes
NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir] # Playwright Chromium, serves the folder itself
```

## How it is checked
- Textbook orbits: circular period within 0.2% of 2*pi*sqrt(r^3/GM); elliptical apsides follow vis-viva; angular momentum drift below 1e-4; moons return to their start after exactly one Kepler period.
- `test/oracle.py` is an independent RK4 integrator (step 0.01 vs the engine's 0.02 leapfrog) with its own copy of the force law. It agrees with the engine on all 120 random shots (outcome and positions at t = 1, 2, 3 within 0.15 units) and confirms 59 of 59 solver-found solutions hit the real ring. A negative control shows shots aimed a few degrees off do not hit, in both programs.
- Levels 1 to 30: deterministic, stored solution hits, straight shot fails at 25 speeds, nothing placed on top of the launch dot.
- Hand-made engine mutants (see the journal for the result).
- Real Chromium (10 checks): a drag fires one shot, a tiny pull does not, hint, next/previous, keyboard, today's level, 375 px width without overflow, no console errors.

Not checked: that the levels are fun; any real person playing; touch hardware; browsers other than Chromium. The oracle shares the physical model with the engine, so it checks the numerics, not the model.
