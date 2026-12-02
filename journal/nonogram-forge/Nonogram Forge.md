---
title: Nonogram Forge
type: ai-project
project: Nonogram Forge
note: hub
status: complete
started: 2026-12-02
completed: 2026-12-02
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/nonogram-forge/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-02
tags: [ai-project]
---

# Nonogram Forge

> A nonogram player with a daily puzzle, plus a drawing mode that tells you whether your picture is a fair puzzle: how many pictures share its clues, and whether logic alone solves it.

> [!QUOTE] The brief
> No brief: the daily run chooses its own project (PLAYBOOK.md).

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 2 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/nonogram-forge/` |
| Run | Live at https://s1lvf1sh.github.io/daily-builds/builds/nonogram-forge/ (or any static server) |
| Test | `node --test test/engine.test.mjs` and `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | One engine file of about 330 lines, one page script, one HTML page |

## What it is

Fill a grid so every row and column shows runs of the lengths in its clue. Five buttons give a daily 10×10 (same for everyone on a date), random 5×5, 10×10 and 15×15 puzzles, and a drawing mode. Check marks cells the clues rule out; Hint points at a cell that logic forces.

Every generated puzzle is accepted only if line logic alone solves it, so none needs guessing. In drawing mode the page counts the answers of your picture's clues (a diagonal pair of dots has two) and "Fix it for me" flips the fewest cells it can find to make it logic-solvable. The picture is in the share link.

## Headline results

- The line solver matched a brute force on 3000 cases. Solution counts matched the size of each clue class over every grid of 3×3, 4×4, 5×4 and 4×5 (about 2.2 million grids, 2845 puzzles compared).
- 60 generated puzzles over six sizes are unique and logic-solvable. 14 checks in real headless Chromium pass.
- 21 of 23 valid mutants caught; the two survivors are equivalent.

## Project notes

- [[Nonogram Forge - Origin & Decisions]]: why this was built, and why this way
- [[Nonogram Forge - Build Log]]: how it was made and checked
- [[Nonogram Forge - How It Works]]: architecture and mechanisms
- [[Nonogram Forge - Value & Future]]: what it is worth and where it could go
- [[Nonogram Forge - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.5 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-02). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
