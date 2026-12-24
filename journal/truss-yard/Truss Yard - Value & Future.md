---
title: Truss Yard - Value & Future
type: ai-project
project: Truss Yard
note: value
date: 2026-12-24
tags: [ai-project, roadmap]
---

# Truss Yard: Value & Future

## Value

For a student, a curious builder or a puzzle fan it shows something books draw badly: why diagonals matter, why long pushed bars buckle first, and how a heavier truck moves the weak point. The auto-size button makes a cost game out of it. Honest value: a teaching toy for a defined but small audience. Nobody has tried it, so Use is a guess (2.5~).

## Limitations

- A point load on a joint, never between joints; no influence-line envelope.
- Pinned, axial-only bars; no bending, wind, fatigue, connections or safety factor. Do not use it for real structures.
- The material and buckling constants are mine and unchecked against a code.
- The budgets are targets, not proven minimums; a cheaper bridge may exist.
- Fixed 12 m span on a 13 by 10 grid.

## Next steps

- Add a safety-factor slider and a "what fails first" replay.
- Let the truck roll between joints with a proper influence-line solve (the oracle could check it exactly).
- Levels with different spans, a river clearance and a cable option.
- A hash-based daily challenge, and a compare-to-optimum figure from a search over shapes (only claim it if the search is exhaustive).

## Recommended next move

Put it in front of one person who has never seen a truss, ask them to make a bridge in five minutes, and watch where they stop.

## Value to the larger system

It shows that a seeded random generator which grows designs the way the real object grows (rather than uniformly at random) is what makes an oracle sweep meaningful.
