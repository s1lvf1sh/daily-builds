---
title: Projection Fit - Origin & Decisions
type: ai-project
project: Projection Fit
note: decisions
date: 2026-12-05
tags: [ai-project, decisions]
---

# Projection Fit: Origin & Decisions

## The brief and its constraints

No brief. PLAYBOOK.md asks for one small finished thing, static, original, checkable, in one session. Earlier notes said past work scored lowest on Use and that the last run's lesson was to try a different domain (text, data, maps).

## How the idea was chosen

- **Maps were untouched** among the daily builds (Sundial Maker used latitude and longitude, but no projection maths).
- **A claim with an independent check.** Distortion can be measured two different ways (differentiate the map, or step around on the sphere), and several projections carry textbook guarantees (conformal, equal-area). That makes an oracle cheap and strong.
- **A question a person actually has.** "Which projection for my area?" is asked by anyone making a map, and the honest answer depends on the shape of the area.
- **Something to poke.** A box you can drag the numbers of, and circles that visibly squash.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Great-circle route planner | Familiar, checkable against known distances | Plenty exist and the maths is one formula |
| Text-diff or readability tool | Different domain | No independent oracle that is more than a second copy of the algorithm |
| Projection explorer with a morph slider | Pretty | No decision at the end; Use would be lower |
| Projection chooser by region (chosen) | A decision at the end, a strong oracle | The Map Projection Wizard by Savric and others already recommends projections, so Originality is low |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| How to measure distortion | Numerical derivative of the forward map only | Hand-derived formulas per projection | One code path for all 16 projections, so a typo in one cannot hide behind a matching hand derivation |
| How to compare projections | Remove each projection's overall scale (use log scale differences) | Compare raw scales | A projection can be drawn at any size; only the variation across the region is meaningful |
| Three criteria plus a combined one | Shape (rms log of the two stretches' ratio), Area (spread of log area), Distance (spread of log stretch), Balanced (root of squares) | One score | People care about different things; Balanced is a judgement and the page says so |
| Standard parallels | One sixth in from the box edges | Optimise them per projection | Simple, a known rule of thumb, easy to explain; optimising would favour conics unfairly in the table |
| Unavailable projections | List them with the reason, never score them | Clamp the box | A score for something that cannot show the box would be a lie |
| Coastlines | Hand-typed, coarse, labelled as such | Vendor a real dataset (licence, size) | No data to vendor safely in one session; they only help orientation |
| Tissot circles | Project 24 points of a true spherical circle | Draw an ellipse from the Jacobian | The picture does not depend on the scoring code, so the two can disagree visibly if one is wrong |

## Deliberately left out

Robinson and other table-based projections, orthographic and gnomonic views, oblique projections other than transverse Mercator, an ellipsoid, optimised standard parallels, exporting a projection definition (PROJ strings), and real coastline data.

Related: [[Projection Fit]] · [[Projection Fit - Build Log]] · [[Projection Fit - How It Works]]
