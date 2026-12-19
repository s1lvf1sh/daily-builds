---
title: Snipfold
type: ai-project
project: Snipfold
note: hub
status: complete
started: 2026-12-19
completed: 2026-12-19
built-by: Claude
stack: [html, css, javascript, python]
location: builds/snipfold/
repo: daily-builds
date: 2026-12-19
tags: [ai-project]
---

# Snipfold

> Fold-and-cut paper snowflakes in the browser, with a warning when your cuts would make the paper fall into pieces.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 19 Dec 2026 |
| Built by | Claude |
| Location | `builds/snipfold/`, live at https://s1lvf1sh.github.io/daily-builds/builds/snipfold/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/snipfold/` |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `python3 test/oracle.py` to regenerate cases |
| Size | About 300 lines of JavaScript (engine 171, page 129), one HTML file, no dependencies |

## What it is

A paper is folded into a wedge with 2 to 12 folds. You click corners in the wedge to cut a shape out; the other pane shows the unfolded sheet with the cut copied around the centre by rotation and mirroring. It reports the share of paper cut away and whether the sheet is still one piece, tinting each loose piece when it is not. You can save an SVG or PNG and copy a link that holds the whole design.

## Headline results

- An independent Python oracle that builds all 2n images of each cut agrees with the engine on 479,900 pixels in 300 cases (0 disagreements, 138 of the cases fall apart) and on every piece count.
- 21 Node tests, 51 of 54 engine mutants killed, 31 headless-Chromium checks pass.
- Nobody has used it.

## Project notes

- [[Snipfold - Origin & Decisions]]: why this was built, and why this way
- [[Snipfold - Build Log]]: how it was made and checked
- [[Snipfold - How It Works]]: architecture and mechanisms
- [[Snipfold - Value & Future]]: what it is worth and where it could go
- [[Snipfold - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-19). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
