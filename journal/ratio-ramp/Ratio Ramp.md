---
title: Ratio Ramp
type: ai-project
project: Ratio Ramp
note: hub
status: complete
started: 2026-12-03
completed: 2026-12-03
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/ratio-ramp/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp

> A colour-ramp maker where contrast depends only on how many steps apart two colours are, so any hue pairs with any other at a known ratio.

> [!QUOTE] The brief
> No brief: the daily run chooses its own project (PLAYBOOK.md).

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 3 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/ratio-ramp/` |
| Run | Live at https://s1lvf1sh.github.io/daily-builds/builds/ratio-ramp/ (or any static server) |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py test/cases.json --vivid`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | One engine of about 190 lines, one page script, one HTML page |

## What it is

Eleven steps from white to black per ramp, spaced so every step multiplies contrast by the same factor (1.335). Steps 4, 5 and 7 apart give at least 3:1, 4.5:1 and 7:1, in any hue and between different ramps. Click a swatch and every other swatch is labelled AAA, AA, 3:1 or neither against it. Paste a brand hex to build a ramp from its hue and chroma, preview a themed card in light or dark, and export CSS variables, JSON or hex lists. The ramps live in the share link.

## Headline results

- An independent Python oracle recomputed the contrast of every pair in 216 ramps: all within 1% of the design, and the three headline guarantees held in every ramp.
- The engine's colours were at least 97% as vivid as a brute-force scan of the 8-bit colour cube found, in 62 cases.
- 21 checks in headless Chromium pass; 26 of 28 mutants caught, the other 2 equivalent.

## Project notes

- [[Ratio Ramp - Origin & Decisions]]: why this was built, and why this way
- [[Ratio Ramp - Build Log]]: how it was made and checked
- [[Ratio Ramp - How It Works]]: architecture and mechanisms
- [[Ratio Ramp - Value & Future]]: what it is worth and where it could go
- [[Ratio Ramp - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.5 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-03). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
