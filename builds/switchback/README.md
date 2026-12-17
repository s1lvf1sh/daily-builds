# Switchback

Open a GPX file (a recorded run, ride or hike) and see how much it really climbs. GPS elevation is noisy, so "total ascent" depends on how much wobble you ignore: Switchback shows that dependence as a curve, reports the total at the noise floor you choose, finds the real climbs (start, length, gain, average and steepest grade), and lists splits per km, mile or 5 km with pace when the file has times.

Live: https://s1lvf1sh.github.io/daily-builds/builds/switchback/

Everything runs in the browser; the file is never uploaded. A synthetic sample (not a real track) is built in.

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/switchback/
python3 test/oracle.py                               # regenerate test/cases.json (seeded)
node --test test/engine.test.mjs                     # 33 tests
node test/mutants.mjs                                # 41 engine mutants
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 17 checks in headless Chromium (Playwright)
```

## Method

1. Parse `trkpt` (or `rtept`) points with a tolerant regex parser (either attribute order, either quote, self-closing, comments ignored).
2. Distance: haversine on the points as recorded (slope ignored).
3. Profile: resample elevation to 10 m steps by distance, then a median filter (default 50 m).
4. Gain/loss: zigzag with a noise floor, so only reversals of at least that many metres count. Floor 0 is the raw sum of every rise.
5. Climbs: up-legs of a zigzag with a 10 m dip tolerance, kept if gain and average grade pass the minimums, with flat lead-in and run-out trimmed.

## How it is checked

- **Independent oracle** (`test/oracle.py`): Vincenty distances on the WGS-84 ellipsoid (404 pairs; the engine's sphere agrees within 0.6%), a separately written zigzag gain/loss on 1,500 random series (exact agreement), and 150 GPX documents generated in six spellings with known points.
- Known-truth profiles (ramps, dips, sawtooth, noise-only) for gain, climbs and splits.
- 41 of 41 engine mutants killed (31 of 44 on the first run; tests added; three dropped as equivalent, see the Build Log).
- Headless Chromium drives the real page: upload, sliders, hover, error paths, 375 px width, no console errors.

## Not checked

No real recorded GPX files, no barometric versus GPS comparison, nothing compared to Strava, Garmin or Komoot totals, no person has used it. The zigzag oracle is a second implementation of the same definition, not a different definition. Time zones and the GPX `<extensions>` data are ignored.
