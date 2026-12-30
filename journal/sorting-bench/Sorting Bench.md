---
title: Sorting Bench
type: ai-project
project: Sorting Bench
note: hub
status: complete
started: 2026-12-30
completed: 2026-12-30
built-by: Claude
stack: [html, javascript, svg, node-test, python-oracle]
location: builds/sorting-bench/
repo: s1lvf1sh/daily-builds
date: 2026-12-30
tags: [ai-project]
---

# Sorting Bench

> A workshop for sorting networks: place compare-and-swap gates on 2 to 8 wires, see exactly which inputs still fail, and get a hint for the best next gate.

> [!QUOTE] The brief
> "You have creative freedom over what to build." (the daily build routine; no other brief)

## At a glance

| | |
|---|---|
| Status | Complete; only headless Chromium was used, and nobody else has tried it |
| Built | 30 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/sorting-bench/`, live at https://s1lvf1sh.github.io/daily-builds/builds/sorting-bench/ |
| Run | Open `index.html` over any static server |
| Test | `node --test test/engine.test.mjs`, `node test/mutate.mjs`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | 141 lines of engine, 314 of page, 300 of tests and oracle |

## What it is

A sorting network is a fixed row of compare-and-swap gates that sorts every possible list, with no decisions made along the way. The bench draws one as wires and gates. You click two wires to add a gate and a gate to remove it. After every change it runs all 2^n lists of 0s and 1s (enough to prove a network correct) and says how many still come out wrong, lists them, and lets you watch any of them travel through the gates.

It also dashes gates that never swap anything, compares your gate count and depth with the best known for that many wires, adds the best single next gate on request, loads bubble sort, odd-even transposition and the smallest known networks, takes typed text, and shares a network as a link.

## Headline results

- 9 Node tests pass. The engine agrees with an independent Python program on 600 networks (2 to 8 wires) that judges every ordering of the numbers, not 0/1 lists: sorts or not, failing-list count, idle gates, layers, depth and the Hint's choice.
- 35 of 35 engine mutants are caught (two equivalent-looking mutations were set aside and are listed in the script).
- 9 checks in headless Chromium pass, with no console errors. The run found two real bugs (wire click areas covered the gates; a bad-link message was erased).

## Project notes

- [[Sorting Bench - Origin & Decisions]]: why this was built, and why this way
- [[Sorting Bench - Build Log]]: how it was made and checked
- [[Sorting Bench - How It Works]]: architecture and mechanisms
- [[Sorting Bench - Value & Future]]: what it is worth and where it could go
- [[Sorting Bench - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-30). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Rate only what was verified.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
