---
title: Error Budget - Value & Future
type: ai-project
project: Error Budget
note: value
date: 2026-12-08
tags: [ai-project, value]
---

# Error Budget: Value & Future

## Honest value

A working tool for a defined audience: first-year science students and anyone writing up measurements who would otherwise use a spreadsheet and hand-derived derivatives. Three things set it apart from a spreadsheet: it takes any formula as text, it ranks the inputs (the part that tells you what to do next), and it shows when the simple rule is not safe. It is not a replacement for a proper uncertainty package: no correlations, no units, no non-normal errors. I would call Use a 2.5, because I have no evidence anyone wants it and the audience is narrow, and Delight a provisional 2: the histogram is pleasant, but there is nothing to play with.

## Limitations

- Inputs are assumed independent. Two readings from one instrument usually are not.
- First-order rule plus a normal-error simulation; the page flags strong nonlinearity but does not offer a better answer than the simulation's numbers.
- One rounding convention (1 figure, 2 if it starts with 1). Some courses insist on 2 figures always; there is a switch for that.
- A formula whose derivative is undefined at the point (for example `abs(x)` at 0) gives a zero slope there with no warning.
- No units, no export to a table.

## Next steps

1. Pairwise correlation entries, and a worked check against published examples (for instance a metrology guide's).
2. Fit mode: propagate through a straight-line fit.
3. A results table for several runs, with copy as LaTeX.
4. Show the derivative formula for each input so a student can check their working.
5. Ask a student to try it, which no rating can replace.

Related: [[Error Budget]] · [[Error Budget - Origin & Decisions]] · [[Error Budget - Lessons & Observations]]
