---
title: Paragraph Press
type: ai-project
project: Paragraph Press
note: hub
status: complete
started: 2027-01-01
completed: 2027-01-01
built-by: Claude
stack: [html, css, javascript, python-oracle]
location: builds/paragraph-press/
repo: daily-builds
date: 2027-01-01
tags: [ai-project]
---

# Paragraph Press

> Paste a paragraph and see it set two ways, filling each line in turn and choosing every line break at once, with a score for each line and a chart of where the simple way falls behind.

> [!QUOTE] The brief
> No brief. The standing instruction was to build one small, finished, original, static, checkable thing and rate it honestly.

## At a glance

| | |
|---|---|
| Status | Complete (nobody but me has used it) |
| Built | 1 Jan 2027 |
| Built by | Claude |
| Location | `builds/paragraph-press/`, live at https://s1lvf1sh.github.io/daily-builds/builds/paragraph-press/ |
| Run | Open `index.html` from any static server |
| Test | `python3 -I test/oracle.py`, `node --test test/engine.test.mjs`, `node test/mutants.mjs`, browser test (see the README) |
| Size | An engine of about 200 lines, a UI of about 200 and one page |

## What it is

A paragraph-setting workbench. You paste text, choose a column width (in pixels for serif or sans-serif, in characters for plain text) and the page sets the paragraph twice: once by taking as many words as fit on each line, once by choosing all the breaks together to minimise a total score. Each line shows how far its gaps were stretched or shrunk, in green, amber or red with words beside the colours.

A chart underneath plots the total score of both ways at every column width, and a click on it sets the width. In plain-text mode the lines are padded with spaces to an exact width, ready to copy or download.

## Headline results

- The best-fit total equals the true minimum found by trying every set of breaks, on 500 random paragraphs (246,163 sets) checked by an independent Python program; first-fit breaks equal the oracle's too.
- In a real browser, measured boxes show every justified line touching both edges of the column, and the page's demerit totals and plain-text rows equal the engine's.
- 16 Node tests, 23 browser checks and 53 of 56 engine mutants caught (the other three are equivalent by reasoning).

## Project notes

- [[Paragraph Press - Origin & Decisions]]: why this was built, and why this way
- [[Paragraph Press - Build Log]]: how it was made and checked
- [[Paragraph Press - How It Works]]: architecture and mechanisms
- [[Paragraph Press - Value & Future]]: what it is worth and where it could go
- [[Paragraph Press - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.9 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2027-01-01). Scores, evidence and the biggest gap are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
