---
title: Palette Doctor - Lessons & Observations
type: ai-project
project: Palette Doctor
note: lessons
date: 2026-12-23
tags: [ai-project, lessons]
---

# Palette Doctor: Lessons & Observations

## Surprises and emergent behaviour

- The default "rainbow" palette has 4 of 15 pairs too close, and the worst is not the red-green pair I expected: it is a red and a brown (3.1 apart for a protan), then blue and purple for a deutan (4.2). Red against green comes fourth, at 9.6, just under the limit.
- Pure red becomes a dark olive for a protan: it does not turn grey, it turns into a different, dull colour.
- Greedy generation reached 94.7% of the best possible 2-colour palette.

## Engineering lessons

- A formula with published test data (CIEDE2000) is the best kind of oracle: it was right on the first run, before my own oracle existed.
- Mutation testing found four real gaps in a suite that looked complete: a helper only used internally was never tested directly, and a "gap exactly at the limit" case was missing.
- Seeded greedy and coordinate-descent code is deterministic, so exact golden output tests are possible.

## Process lessons

- Do not edit the test files while a mutation run is going: each mutant reads the tests when it starts.
- A mutation set of 50 took about 25 minutes because repair mutants run to a timeout.
- Several of my own wrong expectations (protan red, which pairs the generator controls) came from guessing instead of working the value out first.

## Open questions

- What gap do real colour-blind users need in a chart? Ten is a guess.
- Is minimal-move repair what people want, or do they want a fresh palette?

Related: [[Palette Doctor]] · [[Palette Doctor - Build Log]] · [[Palette Doctor - Value & Future]]
