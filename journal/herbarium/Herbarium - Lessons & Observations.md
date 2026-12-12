---
title: Herbarium - Lessons & Observations
type: ai-project
project: Herbarium
note: lessons
date: 2026-12-12
tags: [ai-project, lessons]
---

# Herbarium: Lessons & Observations

## Surprises and emergent behaviour

- Mutated plants mostly look like plants because every plant starts from a hand-written ancestor; pure random rules mostly gave scribbles. A viability filter that only counted stems still let bare sticks through, and I only noticed in a screenshot.
- A fixed number of mutation steps from an ancestor gives a family resemblance across all twelve tiles, which may be dull. I did not measure variety beyond "twelve different strings".

## Engineering lessons

- A hostile-input test with a tiny limit (`[[[[` with a limit of 3) found an infinite loop in a loop whose exit depended on two things moving together. Test limits as small as 3, not only realistic ones.
- A property check (legal, balanced, within the limit, idempotent) plus exact equality only where the spec is unambiguous is a good way to check a sanitiser against a second implementation.
- A mutant that survives is sometimes equivalent (a flower sits where a stem already ended); say so instead of writing a decorative test.
- A mutant on a randomised function needs an assertion about the set of outputs, not one output: crossing "takes both parents" is only visible across many seeds, and parents with far-apart angles stop mutation from faking a mix.

## Process lessons

- The oracle's first run was a hang with no output; a quick run of the Node script alone showed it was not slow, it was stuck.
- Run the full mutant set in the background; it takes a few minutes because the oracle test is part of the suite.

## Open questions

- Does anyone keep a herbarium? Would they come back the next day?
- Is click-to-breed with twelve plants a good pace, or would fewer, larger plants be more fun?
- Do the plants stay interesting after ten generations of picking?
