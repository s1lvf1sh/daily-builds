---
title: Warp and Weft
type: ai-project
project: Warp and Weft
note: hub
status: complete
started: 2026-12-11
completed: 2026-12-11
built-by: Claude
stack: [html, css, javascript, python]
location: builds/warp-and-weft/
repo: daily-builds
date: 2026-12-11
tags: [ai-project]
---

# Warp and Weft

> A small web editor for weaving drafts: click the threading, tie-up and treadling grids and the woven cloth appears, with warnings for floats that would snag.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 11 Dec 2026 |
| Built by | Claude |
| Location | `builds/warp-and-weft/` |
| Run | Open `index.html`, or https://s1lvf1sh.github.io/daily-builds/builds/warp-and-weft/ |
| Test | `node --test test/engine.test.mjs`; `python3 test/mutants.py`; `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | about 330 lines of engine, 230 of page code |

## What it is

Hand weavers describe cloth with three small grids: which shaft each warp thread is threaded on, which shafts each treadle lifts, and which treadle is pressed on each pick. Warp and Weft lets you click those grids and draws the resulting cloth (the drawdown) and a woven-looking preview. It has seven presets (plain, twill, herringbone, diamond, basket, satin, huck), colour strips, rising or sinking shed, a mirror button for point drafts, and a "surprise me" button.

It also reports the pattern repeat, shafts used, longest warp and weft floats (outlined in red above a limit you choose) and how tightly the threads interlace, and it can save and open WIF files (the weaving-draft exchange format) and share a draft as a link.

## Headline results

- 600 random drafts agree with an independent Python oracle, including WIF files written by each side and read by the other.
- 31 of 31 engine mutants killed; 30 browser checks pass in headless Chromium.
- Not checked: any real weaver, any real weaving software.

## Project notes

- [[Warp and Weft - Origin & Decisions]]: why this was built, and why this way
- [[Warp and Weft - Build Log]]: how it was made and checked
- [[Warp and Weft - How It Works]]: architecture and mechanisms
- [[Warp and Weft - Value & Future]]: what it is worth and where it could go
- [[Warp and Weft - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.9 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-11). Biggest gap: no weaver has used it and no real weaving software has opened its files. Scores and evidence are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
