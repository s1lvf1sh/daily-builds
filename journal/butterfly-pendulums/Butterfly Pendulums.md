---
title: Butterfly Pendulums
type: ai-project
project: Butterfly Pendulums
note: hub
status: complete
started: 2026-12-10
completed: 2026-12-10
built-by: Claude
stack: [html, css, javascript, python]
location: builds/butterfly-pendulums/
repo: daily-builds
date: 2026-12-10
tags: [ai-project]
---

# Butterfly Pendulums

> Sixty double pendulums start a millionth of a radian apart and visibly fly apart within seconds; a clickable map of start angles shows where the chaos lives.

> [!QUOTE] The brief
> "Choose, build, verify, document, rate and publish one new project" with creative freedom (the daily playbook).

## At a glance

| | |
|---|---|
| Status | Complete (10 Dec 2026) |
| Built | 10 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/butterfly-pendulums/` |
| Run | Open `index.html` through any static server; live at https://s1lvf1sh.github.io/daily-builds/builds/butterfly-pendulums/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py`, `python3 test/mutants.py`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 180 lines of engine, 190 of page script, no dependencies |

## What it is

A fan of 2 to 150 double pendulums (equal masses, equal rods, no friction) released from rest at angles that differ by a tiny, adjustable gap. Their coloured arms and tip trails overlap into a single ribbon, then separate into a tangle. A log-scale chart shows the distance between the first and last pendulum growing, with a live estimate of the growth rate.

A second panel is a 90 x 90 map of every pair of start angles, coloured by how long until either arm first swings over the top. Click or drag on it to restart the fan from that point. The map's ragged, interleaved regions are where nearby starts have very different futures.

## Headline results

- 16 engine tests pass. 60 trajectories match an independent Hamiltonian oracle (different equations, 10x smaller step) to 1e-6 or better; the oracle's own step-halving check agrees to 5e-10.
- 576 flip-time cells: 0 classification mismatches and 0 time mismatches over 314 flipping cells.
- Normal-mode periods of the small-angle limit match theory (2.621 s and 1.086 s) within 2 ms.
- The page's growth readout (1.33 per s on the default start) matches the oracle's own fit within 1%.
- 27 of 27 engine mutants killed (20 on the first run, 7 after adding tests). 15 checks in headless Chromium pass.

## Project notes

- [[Butterfly Pendulums - Origin & Decisions]]: why this was built, and why this way
- [[Butterfly Pendulums - Build Log]]: how it was made and checked
- [[Butterfly Pendulums - How It Works]]: architecture and mechanisms
- [[Butterfly Pendulums - Value & Future]]: what it is worth and where it could go
- [[Butterfly Pendulums - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.6 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-10). Scores, evidence and the biggest gap are in [[AI Project Ratings]]. Biggest gap: nobody has played with it, so Delight and Use are guesses.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
