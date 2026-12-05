# Projection Fit

Draw a box around the part of the world you care about and see which of 16 map projections distorts it least, ranked by shape, area, distance or all three. The map shows true circles pushed through the projection (Tissot circles), so you can see the distortion as well as read it. Live: https://s1lvf1sh.github.io/daily-builds/builds/projection-fit/

- Scores are measured from the projection itself over a 13 by 13 grid in your box, weighted by true area, with each projection's arbitrary overall scale removed.
- Conic projections put their standard parallels one sixth in from the box edges; everything is centred on the middle of the box. A box may cross 180 degrees.
- A projection that cannot show the whole box (Mercator past 85 degrees, a cone that is nearly flat, the far side of an azimuthal map) is listed as unavailable instead of being scored.
- The link (the `#` part) holds the box, the criterion and the selected projection.

## Run and test

```
python3 -m http.server 8123          # from the repository root
cd builds/projection-fit
node --test test/engine.test.mjs                                   # 14 unit tests
node test/make-cases.mjs && python3 test/oracle.py test/cases.json  # independent oracle, about 6 s
BASE=http://localhost:8123/builds/projection-fit/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
SCRATCH=<empty dir> python3 test/mutants.py                        # 26 mutants
```

## How it is checked

- Oracle (Python, standard library): re-implements all 16 projections and measures distortion a different way (tiny great-circle steps in compass directions, not derivatives of the forward map). It recomputes 864 region/projection scores for 54 regions (10 presets and 44 seeded random boxes, some across 180 degrees) and the ranking order, and agrees on which projections are unavailable. It also confirms the textbook properties (conformal: Mercator, transverse Mercator, Lambert conic, stereographic; equal-area: cylindrical, sinusoidal, Mollweide, Equal Earth, Albers, Lambert azimuthal) and three published shape ratios (Mollweide 2:1, Equal Earth 2.05:1, Winkel tripel 1.637:1).
- Unit tests: closed forms (Mercator scale is sec of latitude), invariance (a region shifted in longitude or mirrored across the equator scores the same), and sanity (a conic wins for the USA, shrinking a box shrinks every distortion).
- Browser (headless Chromium): 24 checks, including link round trip, invalid input messages, a box across 180 degrees, and no horizontal scroll at phone width.
- 26 of 26 mutants caught (each caught by the unit tests or the oracle).

## Not checked

Nobody has used it. The projection formulas come from my memory of the standard references and were checked only through the property tests and the three published ratios, not against a map library or published coordinate tables. The coastlines are hand-typed, very coarse and have gaps where polygons are cut; they are only for orientation. The sphere is perfectly round, so these are not survey numbers. Other browsers were not tried. Only one "balanced" definition (equal weight on shape, area and distance in log units) was tried, and it is a judgement, not a standard.
