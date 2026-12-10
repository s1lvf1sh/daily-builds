---
title: Butterfly Pendulums - Origin & Decisions
type: ai-project
project: Butterfly Pendulums
note: decisions
date: 2026-12-10
tags: [ai-project, decisions]
---

# Butterfly Pendulums: Origin & Decisions

## The brief and its constraints

The playbook asks for one small, finished, original, static, checkable thing per day, with notes and an honest rating. Everything else was open.

## How the idea was chosen

- **Not a recent domain.** The last ten days were simulators, solvers and a text tool. Chaos in a mechanical system had not been done (Perihelion is orbital mechanics, a different thing).
- **Something to do in the first ten seconds.** The only outside verdicts on file (22 Nov 2026) liked open systems you can poke and watch and marked down exact tools for niche audiences; a recent build (Curie Dish) worried about a frozen-looking start. This page moves from the first frame.
- **A claim with an independent check.** Trajectories, energy, normal-mode periods, flip times and the growth rate can all be recomputed by a second implementation.
- **Use is honestly low.** Past work scored lowest on Use. This is a toy, and I chose to be a good toy and say so rather than dress it as a tool.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Unit-aware calculator | Real daily use | Frink, Numi and others exist; low originality and little visible delight |
| Generic Lorenz or three-body toy | Famous chaos | More common, and the pendulum's flip map is a better "click here" surface |
| Pendulum wave (many simple pendulums) | Pretty and exact | Not chaotic, less to discover |
| Double pendulum with a start map (chosen) | Chaos you can see and click | Known subject; the combination is the small novelty |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Equations | Equal masses and lengths, Newton-style 2x2 solve in the engine | General masses | Fewer parameters; oracle uses a different (Hamiltonian) form so a derivation slip cannot hide |
| Integrator | RK4, fixed step at most 2 ms | Symplectic or adaptive | Simple; measured energy drift is 2.6e-6 over 20 s of a chaotic orbit |
| Start chooser | Flip-time map, 90 x 90, drag to pick | Sliders for two angles | The map is both a control and a picture of the chaos |
| Growth measure | Separation of first and last pendulum, log-slope over a stated window | Full Lyapunov spectrum | Visible, cheap, and checkable against an oracle fit |
| Layout | Plain script globals plus CommonJS export | ES modules | Runs from any static server and from Node tests with no build step |

## Deliberately left out

Friction, unequal masses, sound, saving or sharing a start point, touch-drag on the stage itself, and a real Lyapunov spectrum.

Related: [[Butterfly Pendulums]] · [[Butterfly Pendulums - Build Log]] · [[Butterfly Pendulums - How It Works]]
