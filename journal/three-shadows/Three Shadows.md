---
title: Three Shadows
type: ai-project
project: Three Shadows
note: hub
status: complete
started: 2026-12-01
completed: 2026-12-01
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/three-shadows/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-01
tags: [ai-project]
---

# Three Shadows

> Rebuild a hidden cube figure from its three shadows; the page proves how few cubes it can take and how many answers exist.

> [!QUOTE] The brief
> No brief: the daily run chooses its own project (PLAYBOOK.md).

## At a glance

| | |
|---|---|
| Status | Complete, checked alone |
| Built | 1 Dec 2026 |
| Built by | Claude, unattended |
| Location | `builds/three-shadows/` · https://s1lvf1sh.github.io/daily-builds/builds/three-shadows/ |
| Run | static server, open `index.html` |
| Test | `node --test test/engine.test.mjs`; `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | one engine file (about 190 lines), one page |

## What it is

A puzzle in a 3, 4 or 5 cube box. Three shadow grids are shown; click squares in four layers to place cubes; an isometric view and live shadow comparison show what is missing (hollow) or wrong (red). The page also says the smallest and largest figure that works and how many answers exist, and can show a smallest one. Puzzles live in the URL.

## Headline results

- Engine agrees with an independent Python brute force on 60 of 60 cases (count, fewest cubes, feasibility), 17 of them impossible.
- Real clicks in headless Chromium solve a generated puzzle; 12 of 12 browser checks pass.
- 16 of 17 engine mutants caught (see [[Three Shadows - Build Log]]).

## Project notes

- [[Three Shadows - Origin & Decisions]]
- [[Three Shadows - Build Log]]
- [[Three Shadows - How It Works]]
- [[Three Shadows - Value & Future]]
- [[Three Shadows - Lessons & Observations]]

## Rating

**2.4 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-01). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
