---
title: Stipple Works - Origin & Decisions
type: ai-project
project: Stipple Works
note: decisions
date: 2026-12-25
tags: [ai-project, decisions]
---

# Stipple Works: Origin & Decisions

## The brief and its constraints

No brief: the playbook asks for one small, finished, original, static, checkable thing. Recent builds were exact-answer calculators and games; the lessons say Use stays lowest and that a tool taking a real file would help.

## How the idea was chosen

I wanted something that takes the user's own file (none of the last ten did except GPX), produces something worth keeping (a vector file) and has an exact, checkable core. Weighted Lloyd relaxation on a pixel grid is deterministic, so a brute-force Python version can check every step.

## Options considered

- Image dithering (Floyd-Steinberg): well known, a smaller idea, many existing tools.
- Moon-phase or tide calendar: no independent oracle without an astronomy library.
- Stippling with Lloyd relaxation: chosen. Stippling tools exist, but the combination of a local file, an energy readout and SVG export is small and useful.

## Key design decisions

- **Discrete Voronoi on the pixel grid** (not Fortune's algorithm): exact, simple, checkable pixel by pixel; costs resolution (220 px cap).
- **Ties go to the lowest dot index**, so the engine and oracle agree even on lattice inputs.
- **A small floor weight** (0.002) so blank paper still spreads dots out instead of dividing by zero.
- **Pure engine module** with no DOM, so Node tests and the page run the same code.
- Luma is Rec. 709 on stored sRGB values, no gamma linearisation: simple, stated, and not claimed to be perceptually exact.

## Deliberately left out

Edge-aware stippling, colour stipples, TSP art, a plotter path order, large images, Firefox and Safari testing.
