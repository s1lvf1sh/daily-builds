---
title: Mould Roads - Origin & Decisions
type: ai-project
project: Mould Roads
note: decisions
date: 2026-12-16
tags: [ai-project, decisions]
---

# Mould Roads: Origin & Decisions

## The brief and its constraints

The playbook: one small, finished, static, checkable thing, original, verified, documented and rated honestly. No topic was given. Earlier runs scored lowest on Use and the outside verdicts rated open-ended systems you can poke and watch far above exact solvers, so I wanted a thing that moves and responds, with a claim a second program could check.

## How the idea was chosen

- **Poke-and-watch** (Delight): the outside verdicts gave 5 to the systems you can disturb and watch, and 0.5 to the solvers.
- **A checkable mechanism**: a physical model whose answer is also given by a classical algorithm. For one pair of towns the adaptive network provably approaches the shortest path (Bonifaci et al. 2012), so Dijkstra is an independent check, and a dense linear solve in Python is an independent check for every other step.
- **New ground**: 40 builds in, there was nothing on adaptive networks, Kirchhoff circuits or road planning.
- **Doable in a session**: a 360-node graph, a conjugate-gradient solver and a canvas.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| GPX hill-profile analyser | Real files, real use | Delight low, close to existing apps, no real GPX file to test with |
| Moon-phase print calendar | Checkable against Meeus | Sundial Maker already covered astronomy; mostly a lookup |
| Boids murmuration | Beautiful | Nothing independent to check beyond invariants |
| **Adaptive-network roads** | Watchable, exact checks, new | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Map | Jittered triangular lattice, 24 by 15 | Square grid, free Delaunay | Six directions give natural-looking roads; jitter breaks ties so detours vary; a lattice makes clicking and lakes trivial |
| Solver | Jacobi-preconditioned conjugate gradients | Dense solve, Cholesky | Small, no dependency, fast enough (about 0.6 ms a step); the oracle uses a different solver on purpose |
| Pair schedule | Deterministic cycle through all pairs | Random pairs | Makes the engine reproducible, so a second program can follow it step by step |
| Step size in the page | dt 0.15, display the widths at the end of each full round | dt 0.5 live | With dt 0.5 the picture flickered toward whichever pair was current, and the network never counted as settled |
| Lakes | Blocked nodes, edges removed | Painted costs | Roads must go around; the Dijkstra check still applies |
| Default bias | 1.5 | 1 | At 1 the web of near-ties stays dense (188 segments in one test) and reads as a mesh, not roads; the slider still reaches it |

## Deliberately left out

Share links, saving layouts, free placement of towns, road cost by terrain, and any claim that real slime mould or real planners do this. Also no attempt to match real maps.

Related: [[Mould Roads]] · [[Mould Roads - Origin & Decisions]] · [[Mould Roads - Build Log]] · [[Mould Roads - How It Works]] · [[Mould Roads - Value & Future]] · [[Mould Roads - Lessons & Observations]]
