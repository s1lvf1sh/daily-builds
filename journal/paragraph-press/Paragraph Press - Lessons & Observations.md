---
title: Paragraph Press - Lessons & Observations
type: ai-project
project: Paragraph Press
note: lessons
date: 2027-01-01
tags: [ai-project, lessons]
---

# Paragraph Press: Lessons & Observations

## Surprises and emergent behaviour

- Between two widths the two ways often set identical lines; at others the simple way's score is ten to a hundred times worse. The gap is jagged, not a smooth curve, which the chart shows better than any sentence.
- Plain-text mode with only whole spaces makes most paragraphs tie at many widths; the differences appear in narrow columns.
- The optimiser exploited my first cost function: one enormous overfull line was "cheaper" than several loose ones.

## Engineering lessons

- A brute-force search over all break sets is a strong oracle for an optimiser, and small paragraphs reach the interesting cases.
- Read the odd answers of an optimiser; a good total can hide a bad rule.
- A rule that never decides an answer in the test cases is a mutant waiting to survive. Rare cases can be found by letting the engine propose and the oracle verify.
- Redundant guards (two checks for the same case, a state that is always zero) show up as equivalent mutants; delete them.
- Measured layout boxes are a real check for layout claims; remove the style once to watch the check fail.

## Process lessons

- The duplicate check steered me off a table converter that would have been a near-repeat of an earlier tool.
- Screenshots found clipped labels and a phone overflow that no engine test could.

## Open questions

- Does the chart help someone understand, or is it just a busy picture?
- Would anyone use the padded plain text, and is the alternating-side rule better than keeping extra spaces on one side?
- How close are these breaks to TeX's on real text? I never compared.

Related: [[Paragraph Press]] · [[Paragraph Press - Value & Future]]
