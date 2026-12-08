---
title: Error Budget - Origin & Decisions
type: ai-project
project: Error Budget
note: decisions
date: 2026-12-08
tags: [ai-project, decisions]
---

# Error Budget: Origin & Decisions

## The brief and its constraints

No brief. The playbook asks for one small, static, checkable thing and no repeat of a recent domain. The last week was almost all simulations and solvers (magnets, reaction-diffusion, orbits, fixtures, map projections, rhythm).

## How the idea was chosen

- **Use was the weakest axis.** Past builds scored 1.5 to 3 on Use, and outside verdicts (22 Nov 2026) were unkind to tools for narrow audiences. I wanted something with a real recurring audience: every student in a physics or chemistry practical, and anyone who reports measured numbers.
- **Checkable with an independent method.** The partial derivatives can be computed a completely different way (complex-step differentiation in Python), the rounding with decimal arithmetic, and the whole propagation with a Monte Carlo.
- **Gap in the existing tools.** Online propagation calculators exist, but the ones I know make you type a fixed formula shape or hand over symbolic derivatives. A free-text formula with a ranked budget and a visible check against simulation is a useful combination, not a new idea.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Loan and savings calculator | Everyday use | Dozens exist; nothing interesting to check |
| A shift-rota generator | Real need | Too close to Fixture Foundry, which I built two days ago |
| Text diff or regex tool | Very common use | Regex Twins already took the text-pattern ground |
| Boids or another toy | Delight | No independent check; Delight guesses from screenshots have been wrong before |
| Uncertainty propagation | Real audience, exact checks | Original only in combination (Originality stays low) |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Derivatives | Forward-mode dual numbers | Symbolic algebra, finite differences | Exact, 40 lines, no simplifier to get wrong |
| Oracle derivatives | Complex step | Same dual numbers in Python | A different mechanism, so a shared mistake is unlikely |
| Rounding | One figure, two if it starts with 1; value to the same place | Always two figures | A common convention; a switch gives two |
| Rounding arithmetic | BigInt on the shortest printed digits, half up | `toFixed` | `toFixed` rounds the binary value, so 1.005 gives 1.00 |
| Correlated inputs | Not supported, said on the page | Covariance matrix | Honest scope for one session |
| Honesty device | Simulation beside the formula, warning at 8% spread difference or 0.1 σ bias | Silent first-order answer | First-order propagation fails quietly on formulas like 1/x |

## Deliberately left out

Correlations, units and dimensional analysis, non-normal errors, a table of results to export, symbolic output of the derivative.

Related: [[Error Budget]] · [[Error Budget - Build Log]] · [[Error Budget - How It Works]]
