---
title: Switchback - Lessons & Observations
type: ai-project
project: Switchback
note: lessons
date: 2026-12-17
tags: [ai-project, lessons]
---

# Switchback: Lessons & Observations

## Surprises

- The synthetic noise was only about 5 m peak to peak, yet the raw sum of rises was 915 m against 575 m filtered, 59% too high. The sensitivity curve flattens by a 4 m floor (571 m), which is the strongest argument for showing the curve.
- The first run's real bug (a climb including a flat lead-in) appeared only when a test measured length, not gain. Gain and grade-based checks had passed.
- Three of three first-run test failures were two wrong expectations of mine and one real engine fault. Check the test before the code, but not only the test.

## What carries over

- For filters with a threshold, an independent definition is hard; a mutant run exposes weak assertions (tolerances too loose, near-zero speeds that already fail another guard) better than reading the tests.
- Equivalent mutants are common around clamps and small-window guards; decide that from reasoning and write it down.
- Test geometry (length, start) as well as totals.

## Open questions

- What defaults would real files want?
- Is the sensitivity curve something a person finds useful, or only I?

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
