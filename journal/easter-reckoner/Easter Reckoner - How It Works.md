---
title: Easter Reckoner - How It Works
type: ai-project
project: Easter Reckoner
note: how-it-works
date: 2026-12-31
tags: [ai-project, architecture]
---

# Easter Reckoner: How It Works

## Overview

Easter is the first Sunday strictly after the paschal full moon, a date taken from a 19-year table, with 21 March fixed as the equinox. Western churches use the Gregorian table, Orthodox churches the Julian one. The engine computes the table moon, then walks to the next Sunday using day numbers.

## Architecture

```mermaid
flowchart TD
  Y[year] --> W[Gregorian table moon]
  Y --> J[Julian table moon]
  W --> S[next Sunday after moon]
  J --> S2[next Sunday after moon]
  S --> E[easter details]
  S2 --> E
  E --> F[feasts]
  E --> C[coincidence and finder]
  Y --> D[distribution, whole cycle]
```

## File map

| File | Role |
|---|---|
| `src/easter.js` | Engine, a browser global and a `require()` module |
| `src/ui.js` | Page: result, day strip, feast table, histogram, comparison, finder |
| `index.html` | Layout and styles (light and dark) |
| `test/oracle.py` | Independent oracle using `dateutil`; writes `expected.json` |
| `test/engine.test.mjs` | 19 tests |
| `test/mutants.mjs` | 50 engine mutants, run on a temporary copy |
| `test/browser.test.mjs` | 20 checks in headless Chromium |

## Core mechanisms

- **Day numbers.** Both calendars convert to a Julian Day Number, so "next Sunday" and the gap between churches are plain integer differences. The weekday is `(jdn + 1) % 7`.
- **Gregorian moon.** `h = (19a + b - d - g + 15) mod 30` is the days from 21 March to the table full moon, with the two standard corrections (h = 29 becomes 28; h = 28 with a > 10 becomes 27).
- **Julian moon.** `(19c + 15) mod 30` days after 21 March (Julian).
- **Cycles.** The Gregorian calendar repeats its Easter dates every 5,700,000 years and the Julian every 532, so the page can count a complete cycle; 5.7 million iterations take about a second in the browser.
- **The gap.** Orthodox minus Western Easter is always a whole number of weeks.

## Data and formats

No data files. The address holds the year (`#y=2026`). Everything the user types goes through `checkYear` or a range check; text is escaped before it enters the page.

## Performance

The whole-cycle count of 5,700,000 years runs in the page in roughly a second (the browser test waits at most 15 s). Everything else is instant.

Related: [[Easter Reckoner]] · [[Easter Reckoner - Origin & Decisions]]
