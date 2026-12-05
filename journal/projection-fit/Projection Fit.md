---
title: Projection Fit
type: ai-project
project: Projection Fit
note: hub
status: complete
started: 2026-12-05
completed: 2026-12-05
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/projection-fit/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-05
tags: [ai-project]
---

# Projection Fit

> Draw a box on the globe and see which map projection lies least about it, for shapes, areas or distances.

> [!QUOTE] The brief
> No brief: the daily run chooses its own project (PLAYBOOK.md).

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 5 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/projection-fit/` |
| Run | Live at https://s1lvf1sh.github.io/daily-builds/builds/projection-fit/ (or any static server) |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py test/cases.json`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | An engine of about 230 lines, a page script of about 245, coarse coastlines, one HTML page |

## What it is

Pick a preset (Europe, Chile, Indonesia, Alaska to Kamchatka across 180 degrees, the whole world) or type west, south, east and north. The page scores 16 projections over that box and ranks them by shape, area, distance or all three together. A map of the chosen projection shows small true circles pushed through it, so the distortion is visible, and a plain sentence says what the numbers mean.

Projections that cannot show the box (Mercator near the poles, a cone that is nearly flat on the equator, the far side of a hemisphere map) are listed as unavailable instead of being given a misleading score.

## Headline results

- An independent Python oracle that measures distortion with tiny great-circle steps recomputed all 864 scores for 54 regions and agreed on ranking order and on which projections are unavailable.
- Conformal and equal-area claims hold for the six equal-area and four conformal projections on that independent measure, and three published shape ratios match.
- 24 browser checks pass; 26 of 26 mutants caught.

## Project notes

- [[Projection Fit - Origin & Decisions]]: why this was built, and why this way
- [[Projection Fit - Build Log]]: how it was made and checked
- [[Projection Fit - How It Works]]: architecture and mechanisms
- [[Projection Fit - Value & Future]]: what it is worth and where it could go
- [[Projection Fit - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-05). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
