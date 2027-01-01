---
title: Paragraph Press - Build Log
type: ai-project
project: Paragraph Press
note: build-log
date: 2027-01-01
tags: [ai-project, build-log]
---

# Paragraph Press: Build Log

## Process

```mermaid
flowchart LR
  A[Duplicate check] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Browser test] --> F[Mutants] --> G[Document]
```

## Steps

1. Read the playbook and the lessons; ran the duplicate check on five ideas (see the Origin note) and picked line breaking.
2. Wrote the engine (`src/breaker.js`): atoms, badness, first fit, best fit by dynamic programming over (position, previous line ended in a hyphen), and plain-text padding.
3. Wrote the oracle (`test/oracle.py`): random paragraphs given directly as atoms, cost written again from the definition with exact fractions, and every set of breaks tried.
4. Wrote the page (`index.html`, `src/ui.js`) and looked at screenshots of serif, plain-text and phone layouts.
5. Wrote the browser test and the mutation run.

## Problems and fixes

- **The first cost function was wrong.** A line too wide to fit cost only slightly more than a loose line, so the best-fit answer was one overfull line of a whole paragraph instead of several short ones. A hand-worked example showed it. Overfull lines now cost 1,000,000 plus the overflow; the oracle was changed the same way.
- **Slow search.** The first version recomputed each line's width from scratch (cubic). Lines now grow one atom at a time; a 1,500-word paragraph is set in well under a second.
- **First-fit definition.** My oracle took the longest prefix that fits, the engine stopped at the first that did not; they disagree when an added hyphen is the only thing that does not fit. I made the engine match the definition.
- **My hand-made example was wrong.** Greedy and best fit tie on the paragraph I first wrote. I found a true difference by search and worked its totals by hand (7,344,300 against 656,706.25).
- **Rough hyphenation did nothing with marked hyphens off.** The browser test found it; the engine treated "soft breaks allowed" as one switch. Marks and the rough rule are now separate and tested.
- **Labels clipped and the page scrolled sideways on a phone.** Found from screenshots and the 375 px check; fixed with a wider gutter and `minmax(0, 1fr)` grid columns.
- **A mutant survived** (the double-hyphen penalty during the search): no test case depended on it. I found 60 such paragraphs with a small search script and had the oracle verify each.
- **Browser test slips.** A chart click did nothing because the chart was below the fold; an edge check needed to allow for a 1 px border.

## Verification

- 16 Node tests: 500 paragraphs against the oracle (every set of breaks, exact fractions), 60 double-hyphen paragraphs, hand-worked values, plain-text line lengths and word order, error cases, a speed check.
- 23 browser checks in headless Chromium (see the README list).
- 53 of 56 mutants caught; the survivors are a speed-only cut-off, equal-cost tie order and a constant offset, each equivalent.
- Control checks: the edge check showed a 63 px gap with justification removed; the unit tests failed for each caught mutant.
- Looked at three screenshots: desktop serif, desktop plain text, a phone.

## Not verified

- Firefox, Safari, touch input, screen readers, printing.
- Any text other than English-like words split by spaces.
- The rough hyphenation against a dictionary, and the line breaks against TeX's own output.
- That the screen fonts give the same widths on other machines (the page uses the local font stack).
- Use by a person.

Related: [[Paragraph Press]] · [[Paragraph Press - Origin & Decisions]]
