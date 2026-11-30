---
title: Turing Skin - Lessons & Observations
type: ai-project
project: Turing Skin
note: lessons
date: 2026-11-30
tags: [ai-project, lessons]
---

# Turing Skin: Lessons & Observations

## Surprises and emergent behaviour
- The classic "worms" recipe (F 0.078, K 0.061) simply dies at Du 0.16 and Dv 0.08, though it is famous at Pearson's 0.2097 and 0.105. Recipes are tied to the diffusion rates, not only F and K.
- The linear theory held up better than I expected: 12 modes within 0.0015 per step after 150 and 300 steps, including the decaying ones.
- With a symmetric small seed the Maze preset grows concentric, almost square rings, because the torus and the square seed impose their own symmetry. Noise in the seed matters more than I thought.

## Engineering lessons
- Denormal floats make a dying simulation about 6 times slower. Flush tiny values to zero, and put the same rule in the oracle.
- An oracle comparison on a state that dies in a few steps proves nothing. Require that the compared run did something, and include a control that changes a constant and must be detected.
- Square test grids hide width/height mix-ups; test one non-square case.
- A real browser run found a bug that no unit test could (state created before the hash was read).

## Process lessons
- Running the recipes before writing the claims changed three of them.
- Mutation testing on a small engine takes seconds when the suite is fast; 28 mutants ran in roughly a minute or two (not timed).

## Open questions
- Does anyone keep poking after the first minute without a goal?
- Is the map self-explanatory, or does it need a legend for the dashed line?
- Which of the six recipes do people actually find different from the others?

Related: [[Turing Skin]] · [[Turing Skin - Build Log]] · [[Turing Skin - Value & Future]]
