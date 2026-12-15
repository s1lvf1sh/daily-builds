---
title: Cogwise - Value & Future
type: ai-project
project: Cogwise
note: value
date: 2026-12-15
tags: [ai-project, roadmap]
---

# Cogwise: Value & Future

## Value

A clock, orrery, gear-box or lathe change-gear problem is "find tooth counts for a ratio". Cogwise answers it exactly in milliseconds, for any stock of gears, and shows the cost of using fewer stages. The ranked list with ppm errors is the useful part; the animation helps to trust a train at a glance and to see direction and speed. It also makes a good teaching toy for continued-fraction style approximation (compare one stage with two and three).

## Limitations

- A tooth count can be reused without limit. A real change-gear set has one of each, so the best answer may not be buildable.
- Idealised drawing and no fit check (gears on different shafts may collide; shaft spacing and module are free).
- Three stages only for about 45 gear sizes or fewer; four stages not offered.
- Never used by a person. The usefulness claim is reasoning, not evidence.
- Fixed to a module of 1, so centre distances are in module units.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Each gear at most once or N times | Real change-gear sets (the lathe preset becomes honest) | M |
| Minimum tooth/maximum size limits per stage and a centre-distance target in millimetres | Fit-to-a-case design | M |
| Fractional-tooth (hunting tooth) preference and common-factor warnings | Wear-even trains for clocks | S |
| Four stages by sampling | Large ratios such as astronomical trains | M |
| Export the train as SVG or an STL-ready outline | 3D-printing and laser cutting | M |
| Check collisions between gears on different shafts and re-layout | A trustworthy picture | M |

## Recommended next move

Offer the lathe use properly: gears available once each, with presets for common change-gear sets, then ask one person who cuts threads or builds clocks whether the answers are usable.

Related: [[Cogwise]] · [[Cogwise - Lessons & Observations]]
