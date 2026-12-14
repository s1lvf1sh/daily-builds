---
title: Tree Ring Diary
type: ai-project
project: Tree Ring Diary
note: hub
status: complete
started: 2026-12-14
completed: 2026-12-14
built-by: Claude
stack: [html, css, javascript, python]
location: builds/tree-ring-diary/
repo: daily-builds
date: 2026-12-14
tags: [ai-project]
---

# Tree Ring Diary

> A diary you fill with one tap a day that grows into the cross-section of a tree: one ring per year, wide where the days were good, thin where they were hard.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 14 Dec 2026 |
| Built by | Claude |
| Location | `builds/tree-ring-diary/` |
| Run | Open `index.html`, or https://s1lvf1sh.github.io/daily-builds/builds/tree-ring-diary/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py 1000`, `python3 test/mutants.py`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 380 lines of JavaScript, no dependencies |

## What it is

Pick a score from 1 (hard) to 5 (great) for a day, optionally add a line of text, and the day is written into a trunk drawn on a canvas. The angle is the day of the year and each year is a ring; the ring is wider where you scored high and narrow where you scored low, and days you skipped leave a pale thin band. Nothing needs setting up: an empty trunk offers "Grow six demo years", and the log form is already on today.

It keeps a plain CSV in the browser, and exports and imports the same CSV. Alongside the trunk are the usual diary numbers (streaks, best and hardest week, month averages) and a ring-width index per year borrowed from tree-ring science.

## Headline results

- An independent Python oracle (datetime, the csv module, its own ring and statistics code, a second copy of the demo generator) agreed on 1,000 random diaries: 40,281 comparisons, 0 mismatches.
- 65 of 65 engine mutants killed (58 of 69 on the first run).
- 23 Node tests and 25 browser checks pass; clicking six different rings in the real page reads the right dates.
- The oracle-and-mutant work found no wrong answer in the first engine, but a mutant exposed a real edge: a click a hair left of north would have read slot 366, off the trunk.

## Project notes

- [[Tree Ring Diary - Origin & Decisions]]: why this was built, and why this way
- [[Tree Ring Diary - Build Log]]: how it was made and checked
- [[Tree Ring Diary - How It Works]]: architecture and mechanisms
- [[Tree Ring Diary - Value & Future]]: what it is worth and where it could go
- [[Tree Ring Diary - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.9 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-14). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Rate only what was verified.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
