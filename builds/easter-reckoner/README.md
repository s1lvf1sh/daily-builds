# Easter Reckoner

Type a year (1 to 9999) and see when the Western church (Gregorian rules) and the Orthodox churches (Julian rules) keep Easter, the table "paschal full moon" behind each, the gap in weeks, the six feasts that move with it, and a strip of the days around it. Below are three small studies: how often each of Easter's 35 possible dates comes up (any range, or the whole 5,700,000-year Gregorian cycle or the 532-year Julian cycle), the years when the two churches agree, and a finder for the years when Easter falls on a chosen date. The year lives in the page address (`#y=2026`).

Live: https://s1lvf1sh.github.io/daily-builds/builds/easter-reckoner/

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/easter-reckoner/
python3 -I test/oracle.py                            # regenerate test/expected.json (about 2 s; needs python-dateutil)
node --test test/engine.test.mjs                     # 19 tests, including the oracle comparison
node test/mutants.mjs                                # 50 engine mutants (about 15 s)
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 20 checks in headless Chromium; needs the server above
```

## How it is checked

- Python's `dateutil` is the oracle: Western Easter for all 8,417 years 1583 to 9999 and Julian Easter for all 9,674 years 326 to 9999 equal the engine. The Orthodox Gregorian date is converted by separate Python day-number code (and spot-checked against `dateutil`'s own Orthodox method for 1900 to 2099, which errors in some far years).
- The 5,700,000-year and 532-year cycle counts equal an independent count (a port of Butcher's formula, first checked equal to `dateutil` on all 8,417 years).
- 48 of 50 engine mutants are caught; the two survivors are a redundant type check and a one-unit constant change in the day-number conversion that I did not prove equivalent.
- Headless Chromium drives the page: typed years equal the oracle, the whole-cycle button gives the oracle's 35 counts, bad input is refused, a hostile address is ignored, 375 px and dark mode.

## Not checked

No church's own published calendar. The moon is the church's table moon, not the sky's. Western dates before 1583 are proleptic. Julian years 1 to 325 are not compared with the oracle. Only Chromium; no screen reader, touch device or printer. Nobody else has used it.
