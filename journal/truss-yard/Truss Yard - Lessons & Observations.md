---
title: Truss Yard - Lessons & Observations
type: ai-project
project: Truss Yard
note: lessons
date: 2026-12-24
tags: [ai-project, lessons]
---

# Truss Yard: Lessons & Observations

## Surprises and emergent behaviour

- Uniform random bars make almost only mechanisms (1 of 400 analysable). The generator has to grow the structure the way a determinate truss grows.
- A truck standing on a support joint is the case that exposed the reaction bug; no hand example had one.
- Mutants exposed two code paths that could never run, because an earlier rule already refuses those inputs.

## Engineering lessons

- Two solution methods that share no structure (stiffness against tension coefficients) plus an energy identity (virtual work) make a strong check without a third-party library.
- Test the property directly (support reactions must sum to the load; a roller cannot push sideways), not only the numbers.
- A mutation script must verify its baseline first, or a broken test suite reports a perfect kill rate.
- Look at what a field is used for: removing the engine's own residual field and recomputing balance inside the test made that check able to fail.

## Process lessons

- Writing tests from the rule in words (the oracle's edit rules) found no disagreement, but writing the oracle first made me notice which engine rules were redundant.
- Keep shell state out of tests: the browser test chained bars because the page is stateful; an Escape between steps is part of the interface.

## Open questions

- Does colour-by-force make the mechanics click for a newcomer, or is the table what teaches?
- Is a single point load a fair truck, or does it mislead about the worst position?
- Would an exhaustive search over small designs give a believable "best known cost"?
