---
title: Ratio Ramp - Lessons & Observations
type: ai-project
project: Ratio Ramp
note: lessons
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp: Lessons & Observations

## Surprises and emergent behaviour
- Rounding to 8 bits moved measured contrast by at most about 1% over 216 ramps and 45 pairs each, far less than I feared for dark steps.
- The brute-force check found the engine as vivid as any 8-bit colour it sampled within 1.5 degrees of hue and 0.5% of luminance: my fear that fixing luminance would drain colour was not borne out in the 62 cases.
- A request of chroma 0 was not grey until I forced it: choosing the best luminance match among neighbours quietly adds tint.

## Engineering lessons
- Check a headline claim by recomputing it in another language from the output strings, not from internals; the oracle's XYZ route to OKLab also caught nothing, which is evidence the matrices are right.
- Mutants again found a missing boundary test (the AA threshold). Two mutants were equivalent because a fallback made them harmless.
- Check `scrollWidth` on a phone viewport every time; grid columns need `minmax(0,1fr)`.

## Process lessons
- Read the page's own copy against its numbers: a row I wrote from memory ("close to 3:1") was 2.49.

## Open questions
- Would designers want the end steps tinted more than they want the guarantee to span 1 to 21?
- Does a distance rule survive APCA, where contrast depends on polarity and size?
