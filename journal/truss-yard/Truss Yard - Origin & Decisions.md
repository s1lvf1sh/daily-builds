---
title: Truss Yard - Origin & Decisions
type: ai-project
project: Truss Yard
note: decisions
date: 2026-12-24
tags: [ai-project, decisions]
---

# Truss Yard: Origin & Decisions

## The brief and its constraints

The playbook: one small finished static thing, original, checkable, scoped to finish in a session. Recent builds (Palette Doctor, Prism Path, Zine Press, Recur, Snipfold, Meeting Window) were exact-answer tools or puzzles scoring 2.7 to 2.9. The feedback log said the two builds that people found delightful were open-ended systems you can poke and watch.

## How the idea was chosen

I wanted something you can poke, with a physical constraint, a goal and a real independent check. A truss is that: the physics is closed (equilibrium), the failure is visible (a bar snaps or the frame folds), and the maths has more than one independent route (stiffness method, tension coefficients, virtual work, hand-worked triangles). No earlier build touched structures.

## Options considered

- A tower-stacking or rope physics toy: fun, but the only oracle would be another simulation.
- A tool for real engineers (section checks): wider Use, but I could not claim code compliance and had no design standard to check against.
- A bridge builder: chosen. Checkable, playable, teachable.

## Key design decisions

- **Static analysis, not a rigid-body simulation.** Exact answers, so an oracle can compare to 1e-6, and no solver wobble.
- **Stiffness method for the engine, tension coefficients for the oracle.** Different matrices, different arithmetic (floats against 50-digit decimals and rationals), same physics. Redundant trusses only work in the stiffness method; the oracle covers both.
- **Mechanism detection separate from the solve.** A singular matrix says "something is wrong"; a null space says which joints move, which the page can ring in orange.
- **Truck as a point load on a road joint**, with deck panels capped at 4 m. This is an honest simplification, stated on the page.
- **Capacity: yield in tension, Euler buckling (pinned) in compression, with I = 0.5 A².** Simple, clearly labelled and visible in the table. Not a design code.
- **Reject crossing bars and bars through joints** rather than guessing connectivity. A joint dropped on a bar splits it.
- **Auto-size as a fixed-point loop**, because bar weight changes forces.

## Deliberately left out

Bending, wind, fatigue, connections, safety factors, moving-load influence lines, 3-D, a campaign with levels, saved scores beyond a local best, and touch-specific controls.
