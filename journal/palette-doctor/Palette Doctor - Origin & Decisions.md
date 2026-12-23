---
title: Palette Doctor - Origin & Decisions
type: ai-project
project: Palette Doctor
note: decisions
date: 2026-12-23
tags: [ai-project, decisions]
---

# Palette Doctor: Origin & Decisions

## The brief and its constraints

The daily playbook: one small, finished, original, static, checkable thing. Recent days were a puzzle, printing, calendars, paper cutting, time zones and GPS, so I wanted a new domain with a real audience. FEEDBACK.md records that past work scored lowest on Use.

## How the idea was chosen

- **Real need:** about 1 in 12 men has some red-green colour-vision deficiency, and chart palettes routinely put such colours side by side. Anyone making a chart, a map or a UI meets this.
- **Checkable:** CIEDE2000 has published test data, so one part has a truly independent check, which most earlier builds lacked.
- **Not a repeat:** no colour work existed in `builds/`.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| A bare colour-blindness simulator | Easy | Many exist; it gives a picture, not an action |
| Image upload and recolour | Visible | Needs real files and a pixel pipeline; harder to check on one day |
| A palette checker with repair | An action and a number | Chosen |
| A music tool | Fun | The checkable claims were weak |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Distance | CIEDE2000 | Euclidean Lab, CIE76 | The standard difference with published test pairs |
| Vision model | Machado 2009, full severity | Brettel, Vienot | One matrix per type, easy to read; a known model |
| Repair | Coordinate descent on a shortfall energy plus a small move penalty, over a 24-level grid | Gradient search, random restarts | Deterministic, explainable, fast enough (about 1.3 s for 6 colours) |
| Moves | Only colours in failing pairs | Move everything | Keeps a brand palette mostly intact |
| Default gap | 10 | 5, 20 | My rule of thumb; exposed as a slider and labelled as such |
| Generator | Greedy farthest point against background | Optimal packing | Exact optimum is hard; checked to be 94.7% of optimal for n = 2 |

## Deliberately left out

Image upload; partial colour deficiency; a lightness-only (greyscale) check; named colours; exporting to code formats.

Related: [[Palette Doctor]] · [[Palette Doctor - Build Log]] · [[Palette Doctor - How It Works]]
