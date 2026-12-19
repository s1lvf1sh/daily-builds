---
title: Snipfold - Lessons & Observations
type: ai-project
project: Snipfold
note: lessons
date: 2026-12-19
tags: [ai-project, lessons]
---

# Snipfold: Lessons & Observations

## Surprises and emergent behaviour

- A single quadrilateral across the wedge makes a clean ring, and the unfolded sheet shows the hub as a separate decagon or star, which is more striking than I expected for a few lines of code.
- Of 300 random oracle cases, 138 fell apart: with a few polygons of random size the paper is more likely to split than to hold. A human cutting at random would find the "falls apart" state often.

## Engineering lessons

- Two formulations of the same shape (fold the pixel back versus unfold the polygon) give a cheap independent oracle, but only while every polygon is clamped into the wedge, because they differ for shapes that cross a fold. The clamp is what makes the oracle valid, not an optional nicety.
- Both of my first analytic-area failures were polygons outside the wedge. Test shapes need the same constraints as the engine's input.
- Reading the canvas's own pixels back (alpha) and comparing them with the engine at about 57,000 points per check found nothing, but it is the check that says what the user sees.

## Process lessons

- Writing the oracle before the mutants made the survivor list short and mostly equivalent.
- I read screenshots before writing browser tests and caught nothing wrong in the layout; the main risks were in behaviour (focus, snapping), which the tests found.

## Open questions

- Does anyone find the unfolded pane delightful or does it need an animation of the unfold?
- Would real paper-cutters trust the "holds together" verdict, given the grid resolution?

Related: [[Snipfold]] · [[Snipfold - Build Log]] · [[Snipfold - Value & Future]]
