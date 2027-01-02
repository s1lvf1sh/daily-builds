---
title: Code Coach - Lessons & Observations
type: ai-project
project: Code Coach
note: lessons
date: 2027-01-02
tags: [ai-project, lessons]
---

# Code Coach: Lessons & Observations

## Surprises and emergent behaviour

- The classic opening A A B B cannot produce one black and three white, so it splits the 1,296 codes into 13 classes, not 14. I had assumed 14 from counting possible replies; the difference is a reply that is possible for some guess but not this one.
- The coach needs at most 5 guesses and 668 of the 1,296 codes take exactly 5; only one code (the opening guess itself) is solved in 1.

## Engineering lessons

- A written-out tie-break rule makes an "optimal" choice testable: the oracle and the engine must agree on the exact guess, not just its quality.
- Remove a row and recount is a tiny, exact way to point at a wrong entry.
- CSS `display` on a class overrides the `hidden` attribute; add `[hidden]{display:none!important}`.

## Process lessons

- Check every mutation pattern matches exactly once before starting a long run.
- Cache the oracle's output so a mutation run pays for Python once.

## Open questions

- Does seeing the coach's comparison make a person better at the game, or just discourage them?
- Is the daily code a reason to come back, or only noise?

Related: [[Code Coach]] · [[Code Coach - Build Log]] · [[Code Coach - Value & Future]]
