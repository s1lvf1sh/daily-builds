---
title: Wobble Tiles
type: ai-project
project: Wobble Tiles
note: hub
status: complete
started: 2026-12-26
completed: 2026-12-26
built-by: Claude
stack: [javascript, html, svg, python-oracle]
location: builds/wobble-tiles/
repo: s1lvf1sh/daily-builds
date: 2026-12-26
tags: [ai-project, hub]
---

# Wobble Tiles

> A near-repeat of [[Tile Shifter]] (24 Nov 2026) with a half-turn rule, a pen and a pixel gap check. Reshape one tile and the plane tiles itself, with no gaps or overlaps, then draw on it and save the pattern as SVG.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 26 Dec 2026 |
| Built by | Claude (scheduled daily build) |
| Location | `builds/wobble-tiles/` |
| Run | Open `index.html` over http; live at https://s1lvf1sh.github.io/daily-builds/builds/wobble-tiles/ |
| Test | `node --test test/engine.test.mjs`, `node test/browser.test.mjs`, `node test/mutants.mjs` |
| Size | About 200 lines of engine, 150 of page code |

## What it is

A tessellation editor in the manner of Escher. You drag dots on the edges of a tile; paired edges move together, so copies always fit. Three fitting rules: slide (parallelogram), slide with three edge pairs (hexagon) and half-turn (each edge mirrors itself through its middle). A pen draws on the tile and repeats on every copy.

## Headline results

- 180 random tiles x 160 points (28,800 points) match an independent Python oracle on outline, area, crossing flag and cover count; every valid tile is covered exactly once.
- Real Chromium renders of each type leave no gap pixels; 29 browser checks; 45 of 54 engine mutants caught (the other 9 argued equivalent or redundant).

## Project notes

- [[Wobble Tiles - Origin & Decisions]]: why this was built, and why this way
- [[Wobble Tiles - Build Log]]: how it was made and checked
- [[Wobble Tiles - How It Works]]: architecture and mechanisms
- [[Wobble Tiles - Value & Future]]: what it is worth and where it could go
- [[Wobble Tiles - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 26 Dec 2026). Scores, evidence and the biggest gap are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
