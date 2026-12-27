---
title: Flour Ledger
type: ai-project
project: Flour Ledger
note: hub
status: complete
started: 2026-12-27
completed: 2026-12-27
built-by: Claude
stack: [html, css, javascript, python-oracle]
location: builds/flour-ledger/
repo: s1lvf1sh/daily-builds
date: 2026-12-27
tags: [ai-project]
---

# Flour Ledger

> A baker's-percentage dough calculator that returns a cook sheet in grams whose lists add up exactly, with a preferment split, recipe reading and mixing-water temperature.

> [!QUOTE] The brief
> "You have creative freedom over what to build." (the daily build routine; no other brief)

## At a glance

| | |
|---|---|
| Status | Complete, not used by anyone else |
| Built | 27 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/flour-ledger/`, live at https://s1lvf1sh.github.io/daily-builds/builds/flour-ledger/ |
| Run | Open `index.html` over any static server |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `python3 test/oracle.py` |
| Size | About 400 lines of source, 530 lines of tests |

## What it is

You give it a dough formula (flours and their shares, water, salt, yeast and extras, all as a percentage of the flour) and an amount to make. It prints the weights in grams, rounded so each list sums to the batch weight. Switch on a preferment or starter and it makes two lists, the preferment first and then the final dough, and reports the final dough's own hydration.

You can also paste a recipe in grams, kilograms, ounces or pounds and it works out the formula. Cups and spoons are refused with a reason. A separate card turns a target dough temperature into a water temperature. The cook sheet prints on one page.

## Headline results

- 600 random formulas, 6,593 amounts: identical to an exact-fraction Python oracle (1e-9).
- Rounding: for 1,814 lists the rounded lines sum exactly and have the minimum squared error among all floor/ceiling choices (brute force).
- 300 written recipes (104 with a starter) read back to exact percentages.
- 77 of 77 engine mutants caught; 34 browser checks pass in headless Chromium.

## Project notes

- [[Flour Ledger - Origin & Decisions]]: why this was built, and why this way
- [[Flour Ledger - Build Log]]: how it was made and checked
- [[Flour Ledger - How It Works]]: architecture and mechanisms
- [[Flour Ledger - Value & Future]]: what it is worth and where it could go
- [[Flour Ledger - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 27 Dec 2026). Scores, evidence and the biggest gap are in [[AI Project Ratings]]. Biggest gap: no baker has used it, and its preferment and temperature conventions are not checked against an outside source.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
