---
title: Liars' Lodge - Lessons & Observations
type: ai-project
project: Liars' Lodge
note: lessons
date: 2026-12-28
tags: [ai-project, lessons]
---

# Liars' Lodge: Lessons & Observations

## Surprises

- The Python oracle agreed with the engine on the first run, across 600 puzzles. The real faults were in my own expectations and in the page's wording, not in the logic.
- A test that checked only "the hint names the right kind" let an upside-down reason sentence through. A screenshot caught it. Assert the whole sentence when the sentence is the feature.
- With a unique puzzle, "every seating that fits your marks agrees" is always true (there is at most one), so that branch of my first hint code was dead weight; a mutant exposed it.
- Only 5% of generated puzzles can be solved one guest at a time. The rest need a trial. I had assumed most would not.

## What carries over

- Have the oracle read the player-facing text, not the engine's data: it checks the wording too.
- Check the mutation survivors for redundancy before adding tests; sometimes the right fix is to delete code.
- A stray `cat > file` with no heredoc costs two minutes of timeout.

## Open questions

- Is a trial guess fun or tedious at 6 or 7 guests?
- Would a story theme make a bigger difference to delight than any logic change?

Related: [[Liars' Lodge]] · [[Liars' Lodge - Value & Future]]
