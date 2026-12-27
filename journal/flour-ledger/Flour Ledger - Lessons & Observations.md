---
title: Flour Ledger - Lessons & Observations
type: ai-project
project: Flour Ledger
note: lessons
date: 2026-12-27
tags: [ai-project, lessons]
---

# Flour Ledger: Lessons & Observations

## Surprises and emergent behaviour

- Rounding is a real design problem: 11.56 g of salt rounds to 11, not 12, because the lines must add to 1,000 g. Taking the largest remainders is the same as minimising squared error, which the brute force confirmed on 1,814 lists.
- The yeast line is the first to look wrong (1.58 g shown as 1 g is 37% off), so the page flags it and suggests 0.1 g rather than hiding it.

## Engineering lessons

- A constant typed twice (the pound and ounce factors) was wrong in the oracle, not the engine. Disagreement means look at both.
- An independent oracle for rounding is cheap when the lists are short: enumerate floor-or-ceiling choices.
- Mutation testing found ten gaps in a suite that already compared 6,593 amounts: validation boundaries, classification words and link limits are only hit by tests written for them.
- A dead defensive check (`!s.target`) was covered by another check; removing it was better than keeping a surviving mutant.

## Process lessons

- The duplicate check worked as intended: five ideas from five kinds, a weak closest match, a real need (Use) chosen over another toy.
- My hand-worked expectations were wrong twice (a rounding result, a share-sum check). Work out the exact values before writing the assertion.

## Open questions

- Would a baker trust the sheet, or want the exact (unrounded) amounts beside it?
- Is "same flour blend in the preferment" acceptable for most formulas, or does it break the common rye levain?

Related: [[Flour Ledger]] · [[Flour Ledger - Build Log]] · [[Flour Ledger - Value & Future]]
