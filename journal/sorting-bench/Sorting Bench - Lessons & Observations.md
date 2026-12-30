---
title: Sorting Bench - Lessons & Observations
type: ai-project
project: Sorting Bench
note: lessons
date: 2026-12-30
tags: [ai-project, lessons]
---

# Sorting Bench: Lessons & Observations

## Surprises and emergent behaviour

- Greedy hints produce valid networks but 1 to 7 gates over the best known, and the gap grows with wire count (26 against 19 at n = 8).
- At 5 wires the smallest network (9 gates) is 6 layers deep, while the shallowest (5 layers) needs 10 gates.
- Every optimal network I listed for 4 to 7 wires failed when any single gate was removed, as expected.

## Engineering lessons

- A mutation script that edits the real source can leave it broken when stopped. Mutate a temporary copy.
- Full-width click targets under or over small controls must be ordered deliberately; a browser run found the problem within seconds.
- Setting an error message before a fallback that clears messages is a quiet bug; only the browser test found it.

## Process lessons

- A mutant that only changes something unobservable (the all-0 list) is equivalent; say so, do not add a contrived test.
- My expectations for lists and swaps were wrong twice; compute from the rule first.

## Open questions

- Would a person find the 10-second experience engaging, or is it an exercise that needs a teacher?
- Is the click-wire-then-wire interaction easy on a touch screen?

Related: [[Sorting Bench]] · [[Sorting Bench - Build Log]] · [[Sorting Bench - Value & Future]]
