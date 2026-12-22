---
title: Prism Path - Lessons & Observations
type: ai-project
project: Prism Path
note: lessons
date: 2026-12-22
tags: [ai-project, lessons]
---

# Prism Path: Lessons & Observations

## Surprises and emergent behaviour

- The naive generator (random hidden mirrors) almost never produced a level, because random mirrors rarely lie on one beam. Building the hidden answer as a walk of the beam fixed it at once.
- Level difficulty came out as 3 mirrors (34 of 60 seeds), 4 (19), 5 (7): the hidden path has 4 to 6 mirrors, but the true minimum is usually lower.

## Engineering lessons

- A comparator-based shuffle (`sort(() => random() - 0.5)`) is not portable: the same seed gave a different level in Node and Chromium. Shared-seed generators must use only fully specified operations. Only the end-to-end browser test found it.
- A fixed-point sweep over all states makes a cheap oracle for a depth-first trace, and the fixed point shares no code with it.
- Golden outputs for chosen seeds are worth having when the seed is a public contract (the date).

## Process lessons

- Rewrite hand-made expected values slowly; mine were garbled again.
- Mutation runs take about 6 minutes here because some mutants (loop guard off) run to the timeout; start them in the background early.

## Open questions

- Are 3 to 5 mirrors on 8 by 8 the right difficulty?
- Would players rather have a level with several answers or exactly one?
