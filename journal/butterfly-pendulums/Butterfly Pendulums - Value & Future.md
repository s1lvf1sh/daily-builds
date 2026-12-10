---
title: Butterfly Pendulums - Value & Future
type: ai-project
project: Butterfly Pendulums
note: value
date: 2026-12-10
tags: [ai-project, roadmap]
---

# Butterfly Pendulums: Value & Future

## Value

A toy that makes sensitive dependence on initial conditions something you can see in seconds, and a map that shows where it is worst. A teacher or a curious person might use it to explain chaos. It does no work for anyone, so Use is low (1.5).

## Limitations

- Idealised: no friction, equal masses and rods. The conclusions hold for the equations, not for a real pendulum.
- RK4 with fixed steps: energy drifts about 2.6e-6 over 20 s on a chaotic orbit. Fine for display, not for long-time studies.
- The growth readout is a fit over a window that can be short or noisy; it shows nothing until enough samples fall in range.
- The flip map only says when an arm first goes over the top, a rough measure of chaos.
- Only Chromium tested; no one else has used it.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Unequal masses and lengths | More of the parameter space | S |
| Share link for a start point and gap | Something to send a friend | S |
| Sound: pitch from each arm | Makes divergence audible | M |
| Real Lyapunov exponent (tangent dynamics) | A more exact measure | M |
| Drag the arms on the stage to set the start | More direct than the map | M |

## Recommended next move

Ask someone to try it for a minute and say what they did first. Then add the share link, because a toy that can be sent is more likely to be seen.

Related: [[Butterfly Pendulums]] · [[Butterfly Pendulums - Lessons & Observations]]
