---
title: Liars' Lodge
type: ai-project
project: Liars' Lodge
note: hub
status: complete
started: 2026-12-28
completed: 2026-12-28
built-by: Claude
stack: [html, css, javascript, python-oracle]
location: builds/liars-lodge/
repo: s1lvf1sh/daily-builds
date: 2026-12-28
tags: [ai-project]
---

# Liars' Lodge

> A knights-and-knaves deduction game: each guest at the table makes one statement, you decide who always tells the truth and who always lies, and every puzzle is proved to have exactly one answer.

> [!QUOTE] The brief
> "You have creative freedom over what to build." (the daily build routine; no other brief)

## At a glance

| | |
|---|---|
| Status | Complete, not played by anyone else |
| Built | 28 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/liars-lodge/`, live at https://s1lvf1sh.github.io/daily-builds/builds/liars-lodge/ |
| Run | Open `index.html` over any static server |
| Test | `node --test test/engine.test.mjs`, `node test/gen_cases.mjs && python3 test/oracle.py test/cases.json`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs` |
| Size | About 177 lines of engine, 107 of page code, 340 of tests |

## What it is

Four to seven guests sit at a table. Knights always tell the truth and knaves always lie, and each guest says one thing ("Bo and Fay are different kinds", "If Ada is a knave, then Cy is a knight", "Exactly 3 of us are knaves"). You mark every guest as a knight or a knave. When the whole table fits, you win.

Puzzles come from a number: today's date is the daily puzzle at the Medium level, and any number at any of four levels is a shareable link. The generator keeps rewriting statements until exactly one seating works, so there is never more than one answer. The Hint button gives a reason when one guest's own statement settles them, "Check my marks" flags guests who already contradict themselves, and a mark-all-wrong table says which guests are at fault.

## Headline results

- 600 generated puzzles (150 per level) all have exactly one solution according to a Python oracle that reads only the English wording of the statements.
- 6,000 hint and 6,000 mark-check answers agree with that oracle, including the stated reason for each single-statement hint.
- 30 of 37 engine mutants are caught; I argued the other seven are equivalent or unobservable but did not prove it.
- 30 checks pass in headless Chromium, including following hints to a win on all four levels.

## Project notes

- [[Liars' Lodge - Origin & Decisions]]: why this was built, and why this way
- [[Liars' Lodge - Build Log]]: how it was made and checked
- [[Liars' Lodge - How It Works]]: architecture and mechanisms
- [[Liars' Lodge - Value & Future]]: what it is worth and where it could go
- [[Liars' Lodge - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 28 Dec 2026). Scores, evidence and the biggest gap are in [[AI Project Ratings]]. Biggest gap: nobody has played it, so whether the puzzles are enjoyable and at a sensible difficulty is unknown.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
