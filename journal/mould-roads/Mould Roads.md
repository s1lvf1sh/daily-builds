---
title: Mould Roads
type: ai-project
project: Mould Roads
note: hub
status: complete
started: 2026-12-16
completed: 2026-12-16
built-by: Claude
stack: [html, css, javascript, python]
location: builds/mould-roads/
repo: daily-builds
date: 2026-12-16
tags: [ai-project]
---

# Mould Roads

> Drop towns on a map and watch a slime-mould model grow the road network between them, around any lakes you add, with readouts for length and detours.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 16 Dec 2026 |
| Built by | Claude |
| Location | `builds/mould-roads/`, live at https://s1lvf1sh.github.io/daily-builds/builds/mould-roads/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/mould-roads/` |
| Test | `node --test test/engine.test.mjs`, `node test/dump.mjs cases.json 400 && python3 test/oracle.py cases.json`, `python3 test/mutants.py`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 350 lines of JavaScript (engine 213, page 142), one HTML file, no dependencies |

## What it is

A poke-and-watch toy with real numbers behind it. The map is a jittered triangular lattice of 360 nodes. You tap nodes to make towns and, with the lake tool, to flood nodes. Each step the model sends one unit of electrical-style current between one pair of towns through the lattice and lets each road widen in proportion to the flow it carried (the adaptive-network rule from the slime-mould literature). Roads nobody uses fade. After a few hundred steps a network stands: trunks where traffic merges, detours around lakes.

A slider, the trunk bias, changes the exponent on flow: 1 keeps a web of near-shortest paths, higher values merge traffic and thin the network. Readouts give segment count, length, length divided by the straight-line minimum spanning tree, average detour and how many town pairs are joined.

## Headline results

- With one pair of towns and trunk bias 1.5 the network settles on exactly the Dijkstra shortest path on six different lattices; at bias 1 the widest roads are exactly the shortest path.
- 400 random cases (8,434 growth steps) agree with an independent Python oracle (dense Gaussian elimination, its own lattice rule, PRNG port, Kruskal, Dijkstra) to 3.6e-13.
- 59 of 59 engine mutants killed (51 on the first run; tests added for seven survivors; one more dropped as equivalent).
- 43 checks in headless Chromium pass, including all five presets joining every pair of towns.

## Project notes

- [[Mould Roads - Origin & Decisions]]: why this was built, and why this way
- [[Mould Roads - Build Log]]: how it was made and checked
- [[Mould Roads - How It Works]]: architecture and mechanisms
- [[Mould Roads - Value & Future]]: what it is worth and where it could go
- [[Mould Roads - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-16). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. The biggest gap: nobody has played with it, so Delight and Use are guesses, and Use is low because it is a toy, not a planning tool.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
