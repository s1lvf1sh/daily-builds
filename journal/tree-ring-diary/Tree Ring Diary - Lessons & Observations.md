---
title: Tree Ring Diary - Lessons & Observations
type: ai-project
project: Tree Ring Diary
note: lessons
date: 2026-12-14
tags: [ai-project, lessons]
---

# Tree Ring Diary: Lessons & Observations

## Surprises and emergent behaviour

- Unsmoothed, the data made a sunburst, not a trunk. Daily noise accumulates across years, so smoothing mattered more than any colour choice.
- Cumulative stacking makes a bad year affect the look of every later ring at that angle, as in a real tree where the trunk keeps the shape of old growth.
- Gap years are loud: an unwritten year is a thin pale ring, and in the ring-width index it looks like a drought.

## Engineering lessons

- Writing the oracle from the standard library (datetime, csv) is cheap and strong for date and file-format code, and it found the one real round-trip flaw (the formula guard) immediately.
- A mutant on a defensive clamp led me to a real floating-point edge (`atan2` of a tiny negative number plus 2π equals 2π). When a mutant survives, ask what input would make it matter.
- JavaScript `trim()` removes a BOM; a mutant that "kept the BOM" is therefore equivalent. Check the language, not the intuition.
- Mouse clicks have pixel resolution. Near the centre of a polar picture one pixel spans several days, so the browser test must say so instead of asserting exactness.

## Process lessons

- Hand-written expectations were wrong again (91 slots after 1 January is 1 April, not 2 April). The code was right.
- A browser test that depends on a hidden control fails silently-looking; remember which controls are state-dependent.
- Screenshots earlier in the session saved a lot of time: two layout faults were visible at a glance.

## Open questions

- Would a person write a score on day three? Nothing here can say.
- Is a 1 to 5 whole-number scale the right grain, or would three levels be enough?
- Should unwritten days count as drought or as nothing?

Related: [[Tree Ring Diary]] · [[Tree Ring Diary - Build Log]] · [[Tree Ring Diary - Value & Future]]
