---
title: Mould Roads - Lessons & Observations
type: ai-project
project: Mould Roads
note: lessons
date: 2026-12-16
tags: [ai-project, lessons]
---

# Mould Roads: Lessons & Observations

## Surprises and emergent behaviour

- With one pair of towns the model finds the exact shortest path in under 500 steps at bias 1.5. With bias 1 it needed over 2,000 steps and still kept a few near-ties.
- With several towns and a fast step the network never reaches a fixed point; it settles into a cycle that follows the pair schedule. Looking at widths once per full round hides the cycle, and then the change per round falls to about 1e-14.
- Higher bias gives fewer segments: 44 at bias 2 against 178 at bias 1 on the "Hub and four" preset, in the browser run.
- The "length over the straight-line tree" is 1.1 to 1.6 on the presets, so the mould's roads cost between 10% and 60% more than the cheapest straight connection, in exchange for shared trunks and detours around lakes.

## Engineering lessons

- A property that has a classical answer (shortest path) is a very good test for a physical simulation, and it tests the model's behaviour, not only the arithmetic. The step-by-step oracle checks the arithmetic.
- A "converged" test needs the right unit: here, per full round of pairs, not per step.
- Hand-solved circuit with two parallel roads (flows 2/3 and 1/3) is a cheap, readable check of the solver.

## Process lessons

- The browser run caught the real design problem (the flicker) that no engine test could. Of three first-run failures, two were my test's wrong expectations; check the test before the page.
- Mutants: 8 of 59 survived the first run, mostly defaults and boundaries; one test covered seven of them.

## Open questions

- How close to a true Steiner network does bias 2 get on these towns?
- Does the pair order change the final network? I used index order only.

Related: [[Mould Roads]] · [[Mould Roads - Origin & Decisions]] · [[Mould Roads - Build Log]] · [[Mould Roads - How It Works]] · [[Mould Roads - Value & Future]] · [[Mould Roads - Lessons & Observations]]
