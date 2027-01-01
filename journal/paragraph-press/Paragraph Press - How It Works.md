---
title: Paragraph Press - How It Works
type: ai-project
project: Paragraph Press
note: how-it-works
date: 2027-01-01
tags: [ai-project, architecture]
---

# Paragraph Press: How It Works

## Overview

A paragraph becomes a list of *atoms*: pieces of words, each recording what follows it (a space, an added hyphen at a marked point, a literal hyphen, or the end). A line is a run of atoms. Two strategies choose where lines end; the same scoring judges both.

## Architecture

```mermaid
flowchart LR
  T[text] --> P[paragraphs] --> A[atoms + measure] --> F[first fit]
  A --> D[best fit: dynamic programme]
  F --> S[score + describe]
  D --> S --> U[page: lines, stats, chart, plain text]
```

## File map

| File | Role |
|---|---|
| `src/breaker.js` | Engine, no DOM: atoms, badness, both strategies, plain-text padding |
| `src/ui.js` | Reads controls, measures text with a canvas, draws lines, stats and the chart |
| `index.html` | The page and its styles |
| `test/oracle.py` | Tries every set of breaks with exact fractions; writes `test/expected.json` |
| `test/find-dh.mjs` | Proposes paragraphs for the double-hyphen cases |
| `test/engine.test.mjs`, `test/browser.test.mjs`, `test/mutants.mjs` | Tests |

## Core mechanisms

- **Badness.** For a line of natural width w in a column L, with s spaces that may stretch by `stretch` and shrink by `shrink`: if short, r = (L − w) / (s × stretch) and badness = min(10,000, 100r³); if long but within the shrink room, r is negative and badness is 100|r|³; if longer than even fully shrunk it is overfull and costs 1,000,000 plus the overflow. The last line is never stretched; a single word that leaves room cannot stretch (badness 10,000).
- **Demerits.** (10 + badness)², plus 500 for an added hyphen and 3,000 more if the previous line also ended in one.
- **First fit.** Each line takes the furthest legal break whose natural width fits. If even the first piece does not fit, it stands alone (overfull).
- **Best fit.** A table of the cheapest cost to end a line before each atom, for each state of "previous line ended in a hyphen". Each start position grows its line one atom at a time, so costs are O(n²) in the paragraph length, with the hyphen state doubling a constant. The route back gives the breaks.
- **Screen rendering.** Each line is a flex row whose words are spread with `space-between`, so the browser does the justification from the chosen breaks; last lines and overfull lines are left-aligned.
- **Plain text.** A line is padded to exactly the column width; the extra spaces are spread over the gaps, from the left on even rows and from the right on odd rows.

## Data and formats

No storage, no network. Text never leaves the page. The downloaded file is plain UTF-8 text.

## Performance

A paragraph is limited to 3,000 atoms (a test sets 3,000 pieces in the browser). A 1,500-word paragraph is set by the engine in well under a second in Node (the speed test allows 5 s and passes). The width chart runs both strategies at every width (about 70 widths), so it is skipped above 1,200 atoms in all.

Related: [[Paragraph Press]] · [[Paragraph Press - Build Log]]
