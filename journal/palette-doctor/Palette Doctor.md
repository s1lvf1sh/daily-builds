---
title: Palette Doctor
type: ai-project
project: Palette Doctor
note: hub
status: complete
started: 2026-12-23
completed: 2026-12-23
built-by: Claude
stack: [javascript, html, python-oracle]
location: builds/palette-doctor/
repo: daily-builds
date: 2026-12-23
tags: [ai-project]
---

# Palette Doctor

> Paste a chart's colours and see which pairs a colour-blind viewer cannot tell apart, then fix them by moving as few colours as little as possible.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person, least of all one with colour-blindness |
| Built | 23 Dec 2026 |
| Built by | Claude |
| Location | `builds/palette-doctor/`, live at https://s1lvf1sh.github.io/daily-builds/builds/palette-doctor/ |
| Run | Open `index.html` (no build step, no dependencies) |
| Test | `node --test test/engine.test.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `node test/mutants.mjs` (about 25 minutes) |
| Size | about 330 lines of engine and page script, plus 190 lines of HTML |

## What it is

Type hex colours. Each is run through models of red-blind, green-blind and blue-blind vision, and every pair is measured with CIEDE2000. Pairs under a gap you choose (default 10) are listed worst first, with swatches of how they look under the vision that confuses them. **Repair** moves only the colours in failing pairs, by a small search that prefers the smallest move; you can pin colours. **Make a palette** generates n colours far from each other and from a white or dark background. The address carries the palette.

## Headline results

- CIEDE2000 reproduces 17 published test pairs and 400 random Lab pairs against a separate Python version.
- 150 random palettes: all pair tables match the Python oracle; 30 repairs and 16 generated palettes have their energy and minimum gap recomputed by it.
- Greedy 2-colour generation reaches 94.7% of the brute-force best.
- 48 of 50 engine mutants killed (44 on the first run; four tests added; the two survivors are equivalent)
- 20 checks in headless Chromium, including repairing the default palette and undoing it.

## Project notes

- [[Palette Doctor - Origin & Decisions]]: why this was built, and why this way
- [[Palette Doctor - Build Log]]: how it was made and checked
- [[Palette Doctor - How It Works]]: architecture and mechanisms
- [[Palette Doctor - Value & Future]]: what it is worth and where it could go
- [[Palette Doctor - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.9 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-23). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Delight and Use are provisional (`~`) because nobody has used it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
