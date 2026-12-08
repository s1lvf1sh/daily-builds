---
title: Error Budget - How It Works
type: ai-project
project: Error Budget
note: how-it-works
date: 2026-12-08
tags: [ai-project, architecture]
---

# Error Budget: How It Works

## Overview

Three files: `src/engine.js` (pure functions, no DOM), `src/app.js` (inputs, table, histogram canvas, share link) and `index.html`. No build step, no dependencies.

```mermaid
flowchart LR
  T[Measurement lines] --> V[parseVariables]
  F[Formula text] --> P[parseExpr: AST]
  V --> D[evalDual: value and gradient]
  P --> D
  D --> S[sigma = sqrt of sum of squares]
  D --> M[simulate: 20,000 draws]
  S --> R[formatResult: rounded answer]
  S --> C[check: spread ratio and bias]
  M --> C
```

## Mechanisms

- **Parser.** Recursive descent. Precedence: `+ -` below `* /` below unary minus below `^`, with `^` right-associative and `-x^2 = -(x^2)`, matching Python (which the oracle relies on). Errors carry position and plain-language text ("write * between things you multiply").
- **Forward-mode differentiation.** Every node returns a value and an array of partial derivatives, one slot per input that has an uncertainty. Product, quotient and chain rules are applied at each node. A variable that appears twice contributes to the same slot, so `x - x` has zero uncertainty and `x + x` gives 2σ, not √2σ.
- **Propagation.** σ² = Σ (∂f/∂xᵢ · σᵢ)². The share of input i is its term over σ².
- **Rounding.** The uncertainty is first rounded to two figures. If the first digit is 1 keep two figures, otherwise one (and if one-figure rounding carries to 10, move up a place, so 0.096 becomes 0.1). The value is rounded to the same decimal place. All rounding is done with BigInt on the shortest printed digits of the double, half up, so it is exact and independent of binary error. Very large or small numbers print as (v ± u) × 10^k.
- **Simulation.** mulberry32 plus Box-Muller, 20,000 draws, seed fixed so the page shows the same picture each time. Flag raised when the simulated spread differs by more than 8%, the mean has moved by more than 0.1σ, or more than 1% of draws are not numbers.
- **Share link.** The two text boxes are stored in the URL hash.

## Files

| File | Role |
|---|---|
| `src/engine.js` | parser, differentiation, rounding, simulation, `analyze` |
| `src/app.js` | page logic; exposes `window.__result` for tests |
| `test/` | unit tests, oracle, mutants, browser script, generated cases |

## Performance

The engine evaluates the formula 20,000 times per edit, debounced by 120 ms. For the examples that takes a few milliseconds each; I did not time it on a phone, and a long formula with many inputs will cost more.

Related: [[Error Budget]] · [[Error Budget - Build Log]] · [[Error Budget - Value & Future]]
