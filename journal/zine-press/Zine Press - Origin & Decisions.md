---
title: Zine Press - Origin & Decisions
type: ai-project
project: Zine Press
note: decisions
date: 2026-12-21
tags: [ai-project, decisions]
---

# Zine Press: Origin & Decisions

## The brief and its constraints
No brief: pick something interesting and checkable, static, finishable in one session. Recent builds were analysis tools for calendars, GPS and time zones, so I wanted a different domain, something with real files or paper, and a claim with an independent check.

## Why this
Folding a stack of sheets into a booklet has a clean physical truth (read the folded book in order and you must get 1, 2, 3 ...) that can be modelled separately from the formula everyone uses. The need is real: a small zine, a handout or a poem booklet from a home printer. Past work scored lowest on Use, so a tool that produces something you hold beat another toy.

## Decisions
| Decision | Choice | Why |
|---|---|---|
| Input | Typed text, `---` between pages | Breaking pages automatically needs font metrics I could not test; manual breaks are predictable |
| Output | The browser's print dialog, with landscape `@page` and one sheet per side | No PDF library needed, nothing to vendor |
| Oracle | Nested folded leaves read in order | A different derivation from the formula `hi = last - 2i, lo = first + 2i` |
| Blanks | At the end, or before the back cover | Both are common; the second keeps a real back cover |
| Signatures | Fixed sheets per signature, shorter last one | Matches how thick booklets are bound |

## Rejected
- **One-sheet minizine** (eight pages from one sheet with a cut). Nice, but folding it is not planar, so I could not check it with the same kind of model and would have been repeating a layout from memory.
- **Page creep correction.** Needs real paper thickness and a physical test I cannot do.
- **Importing a PDF.** Needs a PDF library; the playbook says avoid dependencies.
- **Automatic text flow.** Not testable here with confidence.
