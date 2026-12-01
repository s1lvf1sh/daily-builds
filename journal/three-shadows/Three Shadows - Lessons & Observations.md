---
title: Three Shadows - Lessons & Observations
type: ai-project
project: Three Shadows
note: lessons
date: 2026-12-01
tags: [ai-project, lessons]
---

# Three Shadows: Lessons & Observations

## Surprises and emergent behaviour
- Random connected figures at 30% fill usually have thousands of answers (14,062 and 46,286 in samples); 3×3×3 puzzles have only a handful. The count is more interesting than I expected, because it shows how loosely three shadows pin a shape down.
- The fewest-cube proof gets hard at 5×5×5: 18 of 30 random puzzles exceeded 2 million nodes.

## Engineering lessons
- A search that stops early (a count limit) cannot also be trusted for a minimum. A test comparing both ways caught it.
- A mutant that makes the generator loop forever is "killed" only by a timeout; say so.
- A missing test (decoder size limit) surfaced only through mutation.

## Process lessons
- Screenshot early: the isometric view was cut off and the unit tests could not see it.
- I wrote a note claiming mutant results before they finished; I corrected it. Write results after the run.

## Open questions
Would anyone want the unique-answer variant? Is the isometric view needed, or are the layers enough?

Related: [[Three Shadows]] · [[Three Shadows - Build Log]] · [[Three Shadows - Value & Future]]
