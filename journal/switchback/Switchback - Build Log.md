---
title: Switchback - Build Log
type: ai-project
project: Switchback
note: build-log
date: 2026-12-17
tags: [ai-project, build-log]
---

# Switchback: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Mutants] --> F[Browser] --> G[Document]
```

## What happened

1. **Engine first** (`src/gpx.js`): parser, haversine, zigzag pivots, resampling, median filter, climbs, splits, time. Quick run on the synthetic sample: 20.0 km, raw 915 m, filtered 575 m, three climbs.
2. **Oracle** (`test/oracle.py`, seeded): Vincenty distances, a separately written zigzag (prefix min/max scans instead of the engine's single-pass state machine), and generated GPX documents. 1,500 series, 404 pairs, 150 documents.
3. **First test run: 22 of 25 passed.** Three failures, all useful:
   - The sawtooth test's expected value was my arithmetic error (the series restarts at 0 each cycle, so the gain is 300, not 200). Test fixed, engine right.
   - A single 8% ramp was reported 3,510 m long instead of about 2,500: the climb started at the beginning of the flat lead-in, because the first pivot is the first occurrence of the minimum. This was a real defect. Fix: trim flat lead-in and run-out (window 50 m, at half the climb's own average grade, at least 1%). First fix used a 100 m window at 1% and still started 80 m early; the 50 m version starts 30 m early, within the test tolerance.
   - A noise-only track kept 35 m of gain at a 3 m floor, where my test said under 30. The expectation was too tight for noise of 6 m range; I changed the claim to "under one eighth of the raw sum" (392 m raw, 35 m filtered).
4. **Page** (`index.html`, `src/ui.js`): SVG profile with hover grade, sensitivity curve, tables, sliders, copy-summary.
5. **Mutation run: 31 of 44 killed.** Thirteen survivors. Ten got tests (coordinate limits, plateau pivot index, fractional data at a 1 m floor, gentle run-out trimming, split grade, stopped time versus moving time, recording gaps, missing-elevation count, default noise, default smoothing). Three were equivalent and dropped: clamping the interpolation fraction (it cannot exceed 1 by construction), the median filter small-window guard (a window of 1 or 2 gives the same result), and collapsing duplicate distances with `>=` (interpolation lands on the same value). Two survivors needed a second try: the recording-gap test first used a gap with near-zero speed, which the speed check already excluded, and the default-noise test's tolerance was too loose (571 versus 575). Final: 41 of 41.
6. **Browser run:** one failure was my wrong expectation (climbs of 149 and 110 m versus a 150 m minimum; I used 120). Another was real: horizontal overflow at 375 px (408 px wide) from the climbs table; wrapped it in a scroll container. Screenshots read at desktop and phone width; fixed the clipped "20 km" axis label and wrapped slider values.

## What was not checked

- **No real recorded GPX file.** Every track is synthetic or generated.
- Barometric versus GPS elevation, and files from specific devices (extensions, pauses, multiple segments with jumps).
- Totals against any other tool.
- The gain oracle is a second implementation of the same definition; only the distance oracle is a different method.
- Safari and Firefox; touch hover on the profile only checked in code (a `touchmove` handler), not on a device.
- Large files (tens of thousands of points) were not timed; the median filter sorts a small window per point, which should be fine, but I did not measure.
- Dark mode was set up in CSS but I did not screenshot it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
