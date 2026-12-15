---
title: Cogwise - Lessons & Observations
type: ai-project
project: Cogwise
note: lessons
date: 2026-12-15
tags: [ai-project, lessons]
---

# Cogwise: Lessons & Observations

## Surprises and emergent behaviour

- Two stages beat one by a factor of about 170 for pi (403 ppm against 2.3 ppm over 15 to 90 teeth). I did not compare with continued fractions.
- Asking for 1/365.2422 with three stages and gears up to 100 only reaches 48 ppm; the reachable range, not the search, is the limit.
- Unreachable targets still give sensible answers once the cut-off is gone: the nearest reachable trains are shown, with their large errors.

## Engineering lessons

- Reading the geometry back from the DOM (translate, rotate, tooth count from the path) and testing the mesh rule independently found a half-tooth phase bug that no engine test could see, and a screenshot had not shown. Test a drawing against the physical rule, not against the code that draws it.
- My first derivation of a meshing phase dropped a pi; deriving it for the general direction by adding a term to a special case is where it went wrong. Derive the general case, then check the special one.
- A guard written for a speculative case (a 50% error cut-off) silently emptied a legitimate preset. Test every preset for non-empty output.
- A mutant that makes the engine hang is a real outcome; the harness must treat a timeout as a kill instead of crashing.
- An oracle that enumerates all trains is only affordable on small sets; choose the case sizes so one run takes about a minute.

## What carries over

- Meet-in-the-middle with a sorted list and an exact error stop rule is a good pattern for any "closest product" problem.
- Exact rational targets make ranking and testing unambiguous.
- Make state tests (aria-selected, hash) part of the same browser run as the picture checks.

## Open questions

- Would a builder prefer fewer teeth, fewer stages or the smallest error? The ranking is my choice.
- How much do people care about the picture compared with the table?

Related: [[Cogwise]] · [[Cogwise - Build Log]]
