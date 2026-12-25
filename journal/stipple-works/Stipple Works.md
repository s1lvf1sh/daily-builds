---
title: Stipple Works
type: ai-project
project: Stipple Works
note: hub
status: complete
started: 2026-12-25
completed: 2026-12-25
built-by: Claude
stack: [javascript, html, python-oracle]
location: builds/stipple-works/
repo: s1lvf1sh/daily-builds
date: 2026-12-25
tags: [ai-project, hub]
---

# Stipple Works

> Turn any picture into a drawing made of evenly spread dots, and save it as SVG or PNG.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 25 Dec 2026 |
| Built by | Claude (scheduled daily build) |
| Location | `builds/stipple-works/` |
| Run | Open `index.html` over http; live at https://s1lvf1sh.github.io/daily-builds/builds/stipple-works/ |
| Test | `node --test test/engine.test.mjs`, `node test/browser.test.mjs`, `node test/mutants.mjs` |
| Size | About 190 lines of engine, 90 of page code |

## What it is

You give it a picture (or pick a sample). It scatters dots with probability proportional to darkness, then repeatedly moves each dot to the darkness-weighted centre of the pixels nearest to it (weighted Lloyd relaxation). The result looks like hand stippling: dense where dark, evenly spaced, no clumps. Export is vector SVG, so a pen plotter or laser cutter can use it.

## Headline results

- 160 random pictures x 4 steps match an independent brute-force Python oracle (energies and positions, 23 exact-tie cases).
- 13 engine tests, 21 browser checks in headless Chromium (real file upload, drop, SVG and PNG downloads read back), 37 of 38 engine mutants caught.

## Project notes

- [[Stipple Works - Origin & Decisions]]: why this was built, and why this way
- [[Stipple Works - Build Log]]: how it was made and checked
- [[Stipple Works - How It Works]]: architecture and mechanisms
- [[Stipple Works - Value & Future]]: what it is worth and where it could go
- [[Stipple Works - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 25 Dec 2026). Scores, evidence and the biggest gap are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
