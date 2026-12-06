---
title: Fixture Foundry - Lessons & Observations
type: ai-project
project: Fixture Foundry
note: lessons
date: 2026-12-06
tags: [ai-project, lessons]
---

# Fixture Foundry: Lessons & Observations

## Surprises and emergent behaviour

- The obvious home/away rule is bad: 36 breaks for 8 teams against a minimum of 6. The good rule differs by one parity test.
- Odd leagues look perfect (0 breaks) mostly because a rest round resets a streak; that is a definition, not a win.

## Engineering lessons

- When a known optimum exists, search a small family of candidate rules against it before building the interface around a bad one.
- A brute force over all orientations for a fixed pairing is cheap for up to 15 games; it checks optimality without trusting the construction.
- Mutation testing again found missing tests (rest runs, CSV guard characters, shuffle uniformity).
- A browser check that navigates to a new hash on an already open page does not reload it; use a fresh page.

## Process lessons

The page screenshot found a missing Final column that no test had asked about. Look at every mode.

## Open questions

Is mirrored home-and-away good enough in practice, or do organisers want the join without a break? Do organisers want times and courts more than any further optimisation?
