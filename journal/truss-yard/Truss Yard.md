---
title: Truss Yard
type: ai-project
project: Truss Yard
note: hub
status: complete
started: 2026-12-24
completed: 2026-12-24
built-by: Claude
stack: [javascript, html-canvas, python-oracle]
location: builds/truss-yard/
repo: daily-builds
date: 2026-12-24
tags: [ai-project]
---

# Truss Yard

> A bridge-building sandbox where every bar shows whether it is being pulled or pushed, and the truck, the sag and the failures are all live.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 24 Dec 2026 |
| Built by | Claude |
| Location | `builds/truss-yard/`, live at https://s1lvf1sh.github.io/daily-builds/builds/truss-yard/ |
| Run | Open `index.html` (no build step, no dependencies) |
| Test | `node --test test/engine.test.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `node test/mutants.mjs` (about 20 seconds) |
| Size | 697 lines of page code (engine 346, page script 268, HTML 83) and 859 lines of tests and oracle |

## What it is

You build a bridge over a 12 m gorge by placing joints and connecting them with steel bars of five thicknesses. A truck of 60, 100 or 150 kN stands on each road joint in turn. The page solves the truss for every position, colours each bar blue (pulled) or red (pushed), draws a ghost of the sagging shape, and flashes any bar that would yield in tension or buckle in compression. If the frame can fold (a rectangle without a diagonal) the joints that can move are ringed in orange. Auto-size gives each bar the thinnest steel that carries its worst load, which turns the toy into a small optimisation game against a cost budget.

It is a teaching model with stated limits (pinned joints, point loads on joints only, no safety factor), not an engineering check.

## Headline results

- 400 random designs: 9,688 bar forces over 939 truck positions equal an independent Python oracle (50-digit decimal stiffness; for 240 determinate designs also exact tension coefficients, the two agreeing to 1e-20 kN). 108 mechanisms get the exact set of movable joints from a rational rank.
- 300 candidate bars and 150 candidate joints: edit rules agree with exact integer geometry.
- The first oracle run exposed a real engine bug (support reactions subtracted dead weight on supports).
- 38 browser checks drive real clicks and drags; the page's own design is passed to the oracle.
- 73 of 75 engine mutants caught; the two survivors are argued to be equivalent, not proven.

## Project notes

- [[Truss Yard - Origin & Decisions]]: why this was built, and why this way
- [[Truss Yard - Build Log]]: how it was made and checked
- [[Truss Yard - How It Works]]: architecture and mechanisms
- [[Truss Yard - Value & Future]]: what it is worth and where it could go
- [[Truss Yard - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**3.0 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-24). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Delight and Use are provisional (`~`) because nobody has used it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
