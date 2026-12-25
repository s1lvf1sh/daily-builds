---
title: Stipple Works - Lessons & Observations
type: ai-project
project: Stipple Works
note: lessons
date: 2026-12-25
tags: [ai-project, lessons]
---

# Stipple Works: Lessons & Observations

## Surprises and emergent behaviour

- Every engine test passed on the first run, including 160 oracle cases with exact ties; that is why I trusted the mutation run to say whether the tests could fail (they could: 34 of 38 at first).
- Browsers and Node can differ in the last bit of a maths function, and a nearest-dot rule turns that into visibly different later steps.

## Engineering lessons

- A pixel-grid Voronoi with an explicit tie rule makes a brute-force oracle exact.
- Lattice-coordinate dots are a cheap way to force ties into a sweep.

## Process lessons

- Equivalent mutants (a slower but correct search bound) are worth naming rather than fixing.
- Compare Chromium and Node only on the first step to near machine precision; later steps need a tolerance.

## Open questions

Does the energy readout mean anything to a non-expert? Is 220 px enough for photographs people care about?
