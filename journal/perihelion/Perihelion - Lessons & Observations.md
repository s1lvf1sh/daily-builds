---
title: Perihelion - Lessons & Observations
type: ai-project
project: Perihelion
note: lessons
date: 2026-11-29
tags: [ai-project, lessons]
---

# Perihelion: Lessons & Observations

## Surprises and emergent behaviour

- Only about 0.4% to 0.8% of the 9,000 scanned shots hit a typical level, yet every level had at least 3: a solvable level exists with a narrow window, so the dotted preview matters for playability.
- Level 1 as first generated could be won by aiming straight at the ring, because the "blocked line" test I wrote (distance from a well to the line) was not the same as "a straight shot fails". A test that flew the shot caught it.

## Engineering lessons

- A second integrator (RK4, 5x smaller step) is an easy independent oracle for a physical model; it agreed on 120/120 outcomes. It shares the force law and my reading of the rules, so it cannot catch a wrong model.
- Run the real page early. The first browser run failed with `undefined is not iterable`: the trail drawer asked for more path points than existed. No unit test would have found it.
- The Python oracle at step 0.002 never finished in 2 minutes; 0.01 took 80 s for 120 cases. Estimate oracle cost before choosing a step.

## Process lessons

- Compare the claim to test, not the implementation: "a straight shot never wins" is tested by flying shots at 25 speeds.
- Mutation runs against a slow suite are slow; filter the suite to the fast tests and say so.

## Open questions

- Are the levels fun, or only solvable? Would a person prefer fewer, hand-tuned levels?
- Does the dotted preview make the game too easy, or is it what makes it playable?

Related: [[Perihelion]] · [[Perihelion - Build Log]] · [[Perihelion - Value & Future]]
