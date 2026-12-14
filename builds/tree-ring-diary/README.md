# Tree Ring Diary

A one-tap daily diary that grows into the cross-section of a tree. Give each day a score from 1 to 5 (hard to great), with an optional one-line note. Every year becomes a ring, and the angle around the trunk is the day of the year: good days grow wide wood, hard days a thin band, days you did not write about a pale thin band, like a drought. Click the trunk to read any day, and see streaks, best and hardest weeks, a ring-width index per year and an average per month. The diary lives in your browser, with CSV import and export and a PNG of the trunk.

Live: https://s1lvf1sh.github.io/daily-builds/builds/tree-ring-diary/

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/tree-ring-diary/
node --test test/engine.test.mjs                    # 23 unit tests
python3 test/oracle.py 1000                         # independent oracle (needs node), about 30 s
python3 test/mutants.py                             # 65 engine mutants, about 10 minutes
NODE_PATH=$(npm root -g) node test/browser.mjs      # 25 checks in headless Chromium (Playwright)
```

Add `?today=2026-12-14` to the page address to pretend it is another day (the tests do).

## How it is checked

- **Oracle** (`test/oracle.py`): Python's `datetime` for calendar maths (parse, day of year, ordinals, adding days, leap rules, every slot of four years), the `csv` module in both directions for the file format, its own statistics (streaks, best and worst week, month and year means), its own ring construction with plain lists (smoothing, cumulative radii, a polar-integral area, width index, hit testing) and a second implementation of the seeded demo generator. Last run: 1,000 random diaries, 40,281 comparisons, 0 mismatches.
- **Mutants**: 65 deliberate engine bugs, all caught. The first run killed 58 of 69; I added tests for the survivors, dropped two mutants as equivalent with the reason written in `mutants.py`, and found one real bug along the way (see below).
- **Browser**: 25 checks driving the real page: one-click logging, arrow and number keys, notes, remove, reload persistence, the demo, clicking six rings and reading the right dates, CSV download and re-import, a junk file refused, markup in a note staying inert, PNG download, no overflow at 375 and 320 px, no console errors.

## Rules the engine follows

- A day is a score 1 to 5 (whole numbers) plus a note of up to 280 characters with control characters removed. Real calendar days only, years 1000 to 9999.
- The trunk has 366 angular slots (a leap-year calendar, 1 January at the top, clockwise). In a common year 29 February is not a day, so its slot copies 28 February's width and the ring has no gap.
- Ring width at a slot: `0.4 + 0.3 * (score - 1)`, so 0.4 to 1.6. A day with no entry is 0.2. Widths are smoothed with a circular 13-day box average, then stacked outward year by year from a pith of radius 1. Years between the first and last entry are rings of unwritten days.
- The ring-width index of a year is its mean width over the mean of all years (a dendrochronology habit): 1.00 is an average ring.
- Streaks count consecutive written days; the current streak still counts if only today is unwritten.
- CSV is `date,score,note`. Notes that start with `=`, `+`, `-` or `@` get a leading apostrophe on export (spreadsheet formula guard) and exactly one is removed on import.

## Not checked

No person has used it for more than a test; the habit it hopes to support (a daily score) is unproven. Only Chromium was driven. The picture was judged by eye from screenshots, not tested for colour-blind legibility. Storage uses `localStorage`, so private windows lose the diary; export a CSV to keep it. Large gaps make the ring-width index swing (a year with one entry is a near-empty ring), which is honest but may surprise.
