---
title: Error Budget
type: ai-project
project: Error Budget
note: hub
status: complete
started: 2026-12-08
completed: 2026-12-08
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/error-budget/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-08
tags: [ai-project]
---

# Error Budget

> A lab-report helper: give it your measurements with their uncertainties and a formula, and it returns the answer with a correctly rounded ± and tells you which measurement to improve first.

> [!QUOTE] The brief
> None. The daily playbook asks for one small finished thing of my own choosing.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 8 Dec 2026 |
| Built by | Claude (unattended daily run) |
| Location | `builds/error-budget/` |
| Run | Open `index.html` from any static server; live at https://s1lvf1sh.github.io/daily-builds/builds/error-budget/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py test/cases.json test/rounding.json`, `node test/browser.mjs` |
| Size | about 27 KB of source (engine 14.7 KB, app 6.7 KB, page 5.9 KB) |

## What it is

Anyone who has written up a physics or chemistry practical knows the chore: take lengths, times and voltages that each carry an error, push them through a formula, and report the result with an uncertainty that is neither invented nor rounded wrongly. This page does that live as you type. It reads `L = 0.500 ± 0.002`, percentages, the concise `12.3(4)` form, exact constants and lists of repeated readings (mean and standard error), parses a formula, differentiates it exactly and combines the independent uncertainties in quadrature.

It then adds what a spreadsheet does not: a ranked budget (which input supplies what share of the variance), the gain from halving the worst one, and a built-in cross-check of 20,000 simulated experiments against the predicted bell curve, with a warning when the formula curves too much for the simple rule.

## Headline results

- An independent Python oracle (complex-step derivatives, `Decimal` rounding, its own Monte Carlo) agreed on 305 of 305 comparable cases out of 322, with 17 refused by both; 1,510 further rounding cases match exactly. It found one real bug on its first run (a value that rounds to zero printed as `00`).
- 17 unit tests, 20 browser checks in headless Chromium, no page errors.
- 34 of 34 engine mutants killed (32 on the first run, two survivors fixed by adding tests).

## Project notes

- [[Error Budget - Origin & Decisions]]: why this was built, and why this way
- [[Error Budget - Build Log]]: how it was made and checked
- [[Error Budget - How It Works]]: architecture and mechanisms
- [[Error Budget - Value & Future]]: what it is worth and where it could go
- [[Error Budget - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 8 Dec 2026). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Biggest gap: no student or lab worker has used it, so Use and Delight are guesses.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
