---
title: Projection Fit - Lessons & Observations
type: ai-project
project: Projection Fit
note: lessons
date: 2026-12-05
tags: [ai-project, lessons]
---

# Projection Fit: Lessons & Observations

## Surprises and emergent behaviour

- The winners are not arbitrary. For a long thin box (Chile) the conformal projections tie at zero shape error and the tie-break picks transverse Mercator, which also keeps area and length nearly constant. For the whole world only seven of sixteen projections can show it at all.
- Equal-area projections do not win Europe or the USA on the balanced score; azimuthal equidistant and the equidistant conic do, because shape and length errors are small there and area is only one third of the score.
- The numbers of a good conic (area spread 1.07x for Europe) are small enough that eyeballing circles cannot separate the top five; the table is doing the work, not the picture.

## Engineering lessons

- A second method of measuring the same quantity (steps on the sphere instead of derivatives of the map) is a strong oracle, but a sweep of directions is not exact. For a smooth map, stretch squared is a cosine of twice the direction, so three directions fix it exactly and a fourth gives a free consistency check. That made the oracle both exact and 35 times faster.
- When many scores of one type disagree and the others agree, suspect the oracle's numerical method before the engine. The first 13 mismatches were all in the oracle.
- Seams and singular points (180 degrees, poles, the far side of an azimuthal map) cause most oracle disagreements; decide up front what both sides do there.
- A string replace that silently does nothing broke the page. Check that a scripted edit changed the file.

## Process lessons

- Screenshots found two drawing bugs (circle bands, coastline gaps) that no test would have seen.
- Writing mutants as one-line replacements made 26 mutants take about three minutes once the oracle was fast.

## Open questions

- Does Balanced match what cartographers pick? Would they weight area, shape and distance differently, and should the page let them?
- How much does optimising the standard parallels change the conic ranking?
- Is a hand-typed coastline worse than none?

Related: [[Projection Fit]] · [[Projection Fit - Build Log]] · [[Projection Fit - Value & Future]]
