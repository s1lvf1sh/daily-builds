---
title: Cogwise
type: ai-project
project: Cogwise
note: hub
status: complete
started: 2026-12-15
completed: 2026-12-15
built-by: Claude
stack: [html, css, javascript, python]
location: builds/cogwise/
repo: daily-builds
date: 2026-12-15
tags: [ai-project]
---

# Cogwise

> Type the ratio you need and the gears you have, and get the gear trains whose tooth counts come closest, then watch the best one turn.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 15 Dec 2026 |
| Built by | Claude |
| Location | `builds/cogwise/`, live at https://s1lvf1sh.github.io/daily-builds/builds/cogwise/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/cogwise/` |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py 600`, `python3 test/mutants.py`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 350 lines of JavaScript (engine 184, page 162), one HTML file, no dependencies |

## What it is

A gear-train designer. You give a target (decimal, fraction or ratio such as `1:12`), the tooth counts you have (ranges and lists) and the most stages you will accept. It searches every one-, two- and three-stage train, ranks the distinct overall ratios by exact error and shows the best twelve. Selecting one draws its gears with real tooth counts, meshed, and turns them; an option restricts two-stage trains to equal centre distance so input and output shafts line up.

It is for clock and orrery makers, model builders and anyone using change gears on a lathe. Examples are built in: pi, one turn per year, the Moon's month, 1:12, the golden ratio and inches to millimetres.

## Headline results

- 600 random cases (4,315 ranked answers) agree with a brute-force Python oracle that enumerates every train with `Fraction`: 0 mismatches.
- 43 of 43 engine mutants killed (40 of 43 on the first run; tests added for the three survivors; two further mutants dropped as equivalent, with reasons in the file).
- 39 browser checks pass three runs in a row, including a mesh test read back from the SVG that caught a real half-tooth phase bug in the drawing.
- Pi with gears of 15 to 90 teeth: 51/25 × 77/50, 2.3 ppm off, found in about 20 ms.

## Project notes

- [[Cogwise - Origin & Decisions]]: why this was built, and why this way
- [[Cogwise - Build Log]]: how it was made and checked
- [[Cogwise - How It Works]]: architecture and mechanisms
- [[Cogwise - Value & Future]]: what it is worth and where it could go
- [[Cogwise - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.9 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-15). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
