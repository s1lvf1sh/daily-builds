---
title: Butterfly Pendulums - Lessons & Observations
type: ai-project
project: Butterfly Pendulums
note: lessons
date: 2026-12-10
tags: [ai-project, lessons]
---

# Butterfly Pendulums: Lessons & Observations

## Surprises and emergent behaviour

- 57% of the 90 x 90 start angles flip within 10 s, and a roughly diamond-shaped island around "both arms hang down" never does (the energy is too low to reach the top).
- With a gap of 1e-5 the first-to-last separation grows at about 1.0 to 1.3 per second, doubling every 0.5 to 0.7 s, and saturates near 1 within about 8 s. That rate changes with the start, which is why the default start was fixed for the oracle comparison.
- Everything I tried matched the oracle first time; the effort went into making tests able to fail (7 mutants survived at first).

## Engineering lessons

- A second formulation of the same physics (Hamiltonian against Newtonian) is a good oracle for a chaotic system because short-time agreement is meaningful while long-time agreement is not. I compared only up to 2 s for trajectories and 3 s for pair separation.
- To test a readout such as a growth rate, drive the page with a fixed time step in a frozen state and replay the same sampling in the oracle.
- Mutants that survive often sit in bounds and conventions (window limits, wrap, sign of a display value), not the physics.

## Process lessons

- Check that files land where the script says; one output went to the wrong folder.
- Tighten tolerances only with a reason: my 1e-6 energy tolerance was wrong for RK4 on a chaotic orbit.

## Open questions

- Does the map-and-fan combination hold a stranger's attention for more than a minute?
- Would a symplectic integrator be a better default for long runs, and would anyone notice?

Related: [[Butterfly Pendulums]] · [[Butterfly Pendulums - Build Log]] · [[Butterfly Pendulums - Value & Future]]
