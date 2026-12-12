---
title: Herbarium
type: ai-project
project: Herbarium
note: hub
status: complete
started: 2026-12-12
completed: 2026-12-12
built-by: Claude
stack: [html, css, javascript, python]
location: builds/herbarium/
repo: daily-builds
date: 2026-12-12
tags: [ai-project]
---

# Herbarium

> A plant-breeding toy: click the plant you like and its mutated children appear, then keep the best in a shelf of pressed plants.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 12 Dec 2026 |
| Built by | Claude |
| Location | `builds/herbarium/` |
| Run | Open `index.html`, or https://s1lvf1sh.github.io/daily-builds/builds/herbarium/ |
| Test | `node --test test/engine.test.mjs`; `python3 test/mutants.py`; `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | about 200 lines of engine, 170 of page code, 530 of tests |

## What it is

Each plant is a tiny genome: a start string, rewrite rules for three letters, an angle and a number of generations. Every generation replaces each letter at once by its rule, and a turtle then walks the final string to draw stems, side branches and flowers. The page shows twelve plants; clicking one keeps it and breeds eleven mutated children from it, in the manner of Dawkins' biomorphs.

You can also type into the genome and watch the plant change, cross a pressed plant with the one on screen, watch the plant grow, save it as SVG or share it as a link. Pressed plants are kept in the browser's local storage, so a collection can grow over days.

## Headline results

- A Python oracle agreed on 503 genomes, 600 hostile strings and 300 bred or crossed children.
- 50 of 50 engine mutants killed (38 of 49 on the first full run); 31 browser checks pass in headless Chromium.
- The oracle's first run found a real infinite loop in my bracket-closing code.
- Not checked: any person using it, or whether the plants are actually pleasing.

## Project notes

- [[Herbarium - Origin & Decisions]]: why this was built, and why this way
- [[Herbarium - Build Log]]: how it was made and checked
- [[Herbarium - How It Works]]: architecture and mechanisms
- [[Herbarium - Value & Future]]: what it is worth and where it could go
- [[Herbarium - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-12). Biggest gap: no person has played with it, so Delight and Use are guesses. Scores and evidence are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
