---
title: Warp and Weft - Lessons & Observations
type: ai-project
project: Warp and Weft
note: lessons
date: 2026-12-11
tags: [ai-project, lessons]
---

# Warp and Weft: Lessons & Observations

## Surprises and emergent behaviour

- A single changed end changes exactly one column of the cloth; the page makes that obvious, which is most of its charm.
- A 5-end satin has weft floats of 4 but warp floats of 1, so one "sinking shed" click turns a smooth warp-faced cloth into a weft-faced one.

## Engineering lessons

- Writing the oracle as a different formulation (a matrix product) and round-tripping a file format through a standard-library parser in both directions is cheap and strong.
- All six first-run mutant survivors were in guards (resize, sanitise, URL safety): write one test per guard.

## Process lessons

- Four of my own expected values were wrong; the engine was right each time. Derive from the rule.
- Browser tests on a tall page need the canvas scrolled into view before clicking, or clicks silently miss.
- I proved one browser test can fail by breaking the page on purpose.

## Open questions

Would a weaver find the float warning useful at the default of 5? Does the WIF open in common software?


Related: [[Warp and Weft]] · [[Warp and Weft - Origin & Decisions]] · [[Warp and Weft - Build Log]] · [[Warp and Weft - How It Works]] · [[Warp and Weft - Value & Future]] · [[Warp and Weft - Lessons & Observations]]
