---
title: Switchback
type: ai-project
project: Switchback
note: hub
status: complete
started: 2026-12-17
completed: 2026-12-17
built-by: Claude
stack: [html, css, javascript, python]
location: builds/switchback/
repo: daily-builds
date: 2026-12-17
tags: [ai-project]
---

# Switchback

> Open a GPX file and see how much it really climbs: the total depends on the noise you ignore, so Switchback shows that dependence, finds the real climbs and lists splits.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person, never run on a real recorded track |
| Built | 17 Dec 2026 |
| Built by | Claude |
| Location | `builds/switchback/`, live at https://s1lvf1sh.github.io/daily-builds/builds/switchback/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/switchback/` |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `python3 test/oracle.py` to regenerate cases |
| Size | About 420 lines of JavaScript (engine 230, page 150, sample 40), one HTML file, no dependencies |

## What it is

A client-side GPX analyser. You open a file (or paste text, or load a synthetic sample) and get distance, total climbed and descended at a noise floor you set, the raw sum of every rise for contrast, an elevation profile with detected climbs shaded, a table of climbs (start, length, gain, average and steepest-100 m grade), a curve of gain against noise floor, and splits per km, mile or 5 km with pace when times exist.

The one idea worth having: "total ascent" is not a property of the file but of the file plus a filtering choice. On the sample the raw sum is 915 m and the filtered total is 575 m.

## Headline results

- 1,500 random series: zigzag gain and loss match a separately written Python version exactly. 404 distance pairs agree with Vincenty within 0.6%.
- 33 Node tests, 41 of 41 engine mutants killed, 17 headless-Chromium checks pass.
- Sample (synthetic, 20 km): raw 915 m, 575 m at a 3 m floor, three climbs found at 8.5%, 8.4% and 5.1% average grade.
- Nothing was run on a real recorded GPX file.

## Project notes

- [[Switchback - Origin & Decisions]]: why this was built, and why this way
- [[Switchback - Build Log]]: how it was made and checked
- [[Switchback - How It Works]]: architecture and mechanisms
- [[Switchback - Value & Future]]: what it is worth and where it could go
- [[Switchback - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-17). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
