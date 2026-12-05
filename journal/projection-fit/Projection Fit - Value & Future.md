---
title: Projection Fit - Value & Future
type: ai-project
project: Projection Fit
note: value
date: 2026-12-05
tags: [ai-project, roadmap]
---

# Projection Fit: Value & Future

## Value

Honest value: it is a decent teaching and sanity-checking tool. Someone starting a map of a region gets an answer to "conic or transverse Mercator?" and sees why. The results match what practice says (conics for mid-latitude countries, transverse Mercator for long thin north-south regions, azimuthal for compact regions), which is mild evidence the scoring is sensible. A GIS user can already get a recommendation from the Map Projection Wizard and similar tools, so this is not new capability; its edge is the ranking with numbers and visible circles.

## Limitations

- Sphere, not ellipsoid: fine for choosing, not for survey work.
- Sixteen projections; no Robinson, no oblique aspects, no optimised parameters.
- "Balanced" is my definition; the best map for a purpose (navigation, population density) may not be the top row.
- Coastlines are crude and have gaps, so a user cannot place a small region by them.
- The ranking says nothing about the look of the whole map or its edges, only about distortion inside the box.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Real coastlines (public-domain Natural Earth, simplified) | Recognisable maps | M |
| Optimise standard parallels per projection | Fairer conic and cylindrical scores | M |
| Export a PROJ string or an EPSG hint | A usable result for GIS | S |
| Click or drag a box on the map | Faster use | M |
| A weights slider instead of four buttons | Let people state what matters | S |

## Recommended next move

Ask someone who makes maps whether the Balanced ranking agrees with their instinct for a region they know; then add real coastlines, because the crude outlines are the weakest part of the page.

Related: [[Projection Fit]] · [[Projection Fit - Lessons & Observations]]
