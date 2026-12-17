---
title: Switchback - How It Works
type: ai-project
project: Switchback
note: how-it-works
date: 2026-12-17
tags: [ai-project, how-it-works]
---

# Switchback: How It Works

## Files

| File | Role |
|---|---|
| `src/gpx.js` | Engine: parse, distance, pivots, gain, resample, median, climbs, splits, analyse. Works in browser and Node |
| `src/sample.js` | Deterministic synthetic 20 km route (seeded generator), not a real track |
| `src/ui.js` | Page: events, SVG drawing, tables |
| `index.html` | Layout and CSS (light and dark) |
| `test/` | Engine tests, oracle, mutant runner, browser test |

## Pipeline

```mermaid
flowchart LR
  T[GPX text] --> P[parse points] --> D[cumulative haversine] --> R[resample to 10 m] --> M[median filter] --> Z[zigzag gain/loss]
  M --> C[climbs] 
  M --> S[splits]
  Z --> V[sensitivity curve]
```

## Mechanisms

- **Parser:** regex over `trkpt` (falling back to `rtept`); comments stripped; coordinates range-checked; invalid points counted, not guessed.
- **Zigzag:** a point is a turning point only after the series moves at least the floor away from it in the other direction. Gain and loss are the sums of up-legs and down-legs between turning points. Floor 0 means the plain sum of every rise. Wobble under the floor, including a trailing wobble at the end, is dropped.
- **Climbs:** the same zigzag on the smoothed profile with a 10 m dip tolerance, so a short rest dip does not split a climb. Legs are kept if gain is at least 25 m and the average grade at least 3% (both adjustable), after trimming flat lead-in and run-out. Steepest grade is the maximum over a 100 m window.
- **Moving time:** the sum of intervals up to 30 s long at 0.3 m/s or faster, so stops and recording gaps are excluded.
- **Splits:** boundaries interpolated on the profile; time interpolated on distance (scaled because the profile length differs slightly from the point-to-point total).

## Performance

The sample (801 points) analyses in a few milliseconds, and every slider recomputes everything synchronously. Not measured on large files.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
