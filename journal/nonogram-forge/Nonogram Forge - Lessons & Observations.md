---
title: Nonogram Forge - Lessons & Observations
type: ai-project
project: Nonogram Forge
note: lessons
date: 2026-12-02
tags: [ai-project, lessons]
---

# Nonogram Forge: Lessons & Observations

## Surprises and emergent behaviour
- Of all 4×4 clue classes, about 10 percent have more than one picture (5834 of 58196), and in 5×4 about 11 percent. Ambiguity is common even in tiny grids, so the drawing verdict is not a corner case.
- Some unique puzzles cannot be finished by line logic alone, so "unique" and "logic-solvable" really are different claims and the page says which.

## Engineering lessons
- Grouping every possible grid by its clues gives a free, fully independent oracle for solution counts: the group size is the answer.
- All tests passing first time is not evidence. Mutants found one missing test (size limit) and showed two survivors were equivalent.
- A mutation list should be checked for no-ops before counting survivors.
- CSS `display:flex` beats the `hidden` attribute; a screenshot caught what tests did not.

## Process lessons
- Look at the generated artefact, not only its clues: unconstrained random puzzles looked like slabs until I read a screenshot.

## Open questions
- Would people make and share their own puzzles, or only play the daily one?
- Is blob art pleasant enough, or is it the drawing mode that gets used?
