---
title: Error Budget - Lessons & Observations
type: ai-project
project: Error Budget
note: lessons
date: 2026-12-08
tags: [ai-project, lessons]
---

# Error Budget: Lessons & Observations

## Surprises

- The oracle's first run found a genuine bug in my rounding (`00` for a value that rounds to zero) that my unit tests had not covered, because I had only tried values that survive rounding. Random cases with the uncertainty larger than the value reach it at once.
- Most of the 4 other disagreements on the first run were the oracle's own definitions (cube roots of negatives, exact inputs), not the engine's.
- Two mutants survived only because every test case tripped both halves of a two-part condition. A test must trip each part alone.
- `toFixed` rounds the binary value, so `(1.005).toFixed(2)` is `1.00`. Doing the rounding on the shortest printed digits with BigInt made the answer match decimal arithmetic exactly.

## What carries over

- A different mechanism for the same quantity (complex step against dual numbers, `Decimal` against BigInt) is a cheap independent oracle for any numeric tool.
- Add random cases whose parameters cross the edges of the rounding or formatting rules, not just typical values.
- For compound conditions, write one test per half.

## Open questions

- Is the first-order answer with a flag enough, or would a student rather see the simulation's interval as the headline when the flag fires?
- Do students expect two figures on the uncertainty by default?

Related: [[Error Budget]] · [[Error Budget - Build Log]] · [[Error Budget - Value & Future]]
