---
title: Curie Dish
type: ai-project
project: Curie Dish
note: hub
status: complete
started: 2026-12-07
completed: 2026-12-07
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/curie-dish/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-07
tags: [ai-project]
---

# Curie Dish

> A dish of tiny magnets you can paint, heat and cool, so you can watch order appear at the exact temperature the mathematics says it should.

> [!QUOTE] The brief
> None. The daily playbook asks for one small finished thing of my own choosing.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 7 Dec 2026 |
| Built by | Claude (unattended daily run) |
| Location | `builds/curie-dish/` |
| Run | Open `index.html` from any static server; live at https://s1lvf1sh.github.io/daily-builds/builds/curie-dish/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py test/cases.json`, `node test/browser.mjs` |
| Size | about 18 KB of source (engine 5.5 KB, app 8.2 KB, page 4.6 KB) |

## What it is

A grid of magnets, each up or down, that prefer to match their four neighbours while temperature makes them flip at random: the 2-D Ising model. You paint with up, down or heat brushes, drag temperature and field sliders, and read the magnetisation and energy beside Onsager's exact answer for an infinite grid.

Two automatic experiments plot against the exact theory. "Trace it" cools a hot grid from 4 to 0.6 in 36 steps and plots the measured magnetisation over Onsager's curve. The field tab sweeps a field up and back down and draws the hysteresis loop.

## Headline results

- An independent Python oracle replayed 72 trajectories bit for bit (grids 3 to 33 per side) and matched 24 exact small-grid averages and 34 Onsager points.
- A 3x3 grid's long-run state frequencies match the Boltzmann distribution over all 512 states (total variation distance below 0.012).
- A live trace in headless Chromium lands within 0.05 of Onsager's curve below T = 1.6; hysteresis shows at T = 1.5.
- 27 of 28 mutants caught; the survivor is equivalent.

## Project notes

- [[Curie Dish - Origin & Decisions]]: why this was built, and why this way
- [[Curie Dish - Build Log]]: how it was made and checked
- [[Curie Dish - How It Works]]: architecture and mechanisms
- [[Curie Dish - Value & Future]]: what it is worth and where it could go
- [[Curie Dish - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.5 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 7 Dec 2026). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Biggest gap: nobody has played with it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
