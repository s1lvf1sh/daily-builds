---
title: Curie Dish - Origin & Decisions
type: ai-project
project: Curie Dish
note: decisions
date: 2026-12-07
tags: [ai-project, decisions]
---

# Curie Dish: Origin & Decisions

## The brief and its constraints

No brief. The playbook asks for one small, static, checkable thing, with no repeat of recent domains. Recent builds covered scheduling, maps, rhythm, colour, nonograms, dice, waves, reaction-diffusion and more.

## How the idea was chosen

- **Checkable with an independent answer.** The Ising model has an exact solution (Onsager, 1944) and a 4x4 grid can be summed over all 65,536 states, so the claim "the dish behaves like the real model" can be tested three ways.
- **Open-ended to poke.** Outside verdicts (22 Nov 2026) favoured sandboxes you can watch over exact solvers for narrow audiences, so I chose something with a first ten seconds: it moves on its own, you can paint on it, and a button runs an experiment.
- **New domain.** Statistical physics had not been done.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Boids flocking | Pretty, instantly watchable | No exact answer to check against |
| A text or data tool | Higher Use | Nothing I could check independently in one session that I was excited about |
| Percolation explorer | Exact threshold known only numerically | Weaker oracle than Onsager |
| Ising dish | Exact theory, exact enumeration, live visual | Common demo, so Originality is low |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Dynamics | Metropolis, random-site | Wolff clusters, checkerboard | Single flips are what you see and what a brush perturbs; Wolff cannot include a field simply |
| Exact comparison | Show Onsager next to live numbers; 4x4 shows its exact average | Hide the theory | The overlay is the small original part |
| Experiments | Trace and field loop run in the page | Static plots | A visitor gets something to do at once |
| Oracle | Replay bit for bit in Python | Only statistical checks | Exact agreement is much stronger than a tolerance |

## Deliberately left out

Wolff or other cluster updates, other lattices, a Potts or XY variant, sound, saving and sharing a dish, and any claim about the critical exponents.

Related: [[Curie Dish]] · [[Curie Dish - Build Log]] · [[Curie Dish - How It Works]]
