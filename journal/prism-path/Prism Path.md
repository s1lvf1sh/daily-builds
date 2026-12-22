---
title: Prism Path
type: ai-project
project: Prism Path
note: hub
status: complete
started: 2026-12-22
completed: 2026-12-22
built-by: Claude
stack: [javascript, html-canvas, python-oracle]
location: builds/prism-path/
repo: daily-builds
date: 2026-12-22
tags: [ai-project]
---

# Prism Path

> A laser-and-mirror puzzle with one level a day, where the mirror budget is the proven minimum, so a level is never unsolvable and never has a spare mirror.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never played by a person |
| Built | 22 Dec 2026 |
| Built by | Claude |
| Location | `builds/prism-path/`, live at https://s1lvf1sh.github.io/daily-builds/builds/prism-path/ |
| Run | Open `index.html` (no build step, no dependencies) |
| Test | `node --test test/engine.test.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `node test/mutants.mjs` (about 6 minutes) |
| Size | 359 lines (engine 148, page script 156, HTML 55) |

## What it is

A lamp fires a beam across an 8 by 8 board with walls. Rings must be lit. You click squares to place `/` and `\` mirrors, but you get exactly as many as the level needs. Some boards have half mirrors, which pass the beam on and also bounce it. Each date is a level (the date as YYYYMMDD is the seed), any number is a level, and a link carries the level number so everyone gets the same puzzle.

The twist is in the generator: it hides a random path of mirrors, lights some cells on it as rings, then asks an exact solver for the true minimum and keeps only levels that need 3 to 5 mirrors. The solver is also behind the Hint and Show Solution buttons.

## Headline results

- 600 random boards: lit cells identical to an independent Python oracle (1,277 lit cells in total).
- 250 small boards: the solver's minimum mirror count equals a brute force over every placement on every empty cell in Python (123 solvable, 127 not within 3).
- 60 generated levels: each solvable, budget equal to the minimum, one fewer has no solution.
- 37 of 37 of 37 engine mutants killed (33 of 37 on the first run; two tests added, full rerun).
- 18 checks in headless Chromium, including winning a level by clicking the solver's answer.

## Project notes

- [[Prism Path - Origin & Decisions]]: why this was built, and why this way
- [[Prism Path - Build Log]]: how it was made and checked
- [[Prism Path - How It Works]]: architecture and mechanisms
- [[Prism Path - Value & Future]]: what it is worth and where it could go
- [[Prism Path - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-22). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Delight and Use are provisional (`~`) because nobody has played it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
