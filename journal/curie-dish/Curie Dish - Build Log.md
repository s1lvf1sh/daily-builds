---
title: Curie Dish - Build Log
type: ai-project
project: Curie Dish
note: build-log
date: 2026-12-07
tags: [ai-project, build-log]
---

# Curie Dish: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Page] --> D[Tests and oracle] --> E[Mutants] --> F[Browser] --> G[Document]
```

## Steps

1. Wrote the engine (lattice, energy, Metropolis sweep, Onsager closed forms, exact enumeration, brush, presets).
2. Wrote the page and looked at a screenshot at T = 1.6 and after a trace: the dots followed Onsager's curve.
3. Wrote 12 Node tests, a Python oracle, 28 mutants and a 24-check browser script.
4. Wrote the notes, rating and index entries.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Page files missing | A heredoc call used a wrong tool name and failed; the screenshot script said an element was null | Rewrote both files with the file tool | Page loaded |
| My disc test expected a magnetisation of 0.5 to 0.8 | Test failed at 0.297 | The area is pi L^2 / 9, so m = 1 - 2 pi / 9 = 0.30; fixed the test | Pass |
| My remembered e(T = 1) was wrong | -1.997 against my -1.7455 | Replaced with the low-temperature series -2 + 8 exp(-8/T) | Pass |
| Browser checks of the checker and disc presets failed | Readouts lag one animation frame, and a resumed run changed the state | Waited 120 ms and kept it paused | 24 of 24 |
| A burn-in mutant survived | Tests all started ordered or at equilibrium | Added a hot run from an ordered start | Killed |

## Verification

- Node: 12 of 12 tests pass.
- Oracle: 72 trajectories bit for bit, 24 exact averages, 34 Onsager points, 0 failures; it also checks its own exact energy against the derivative of ln Z.
- Mutants: 27 of 28 killed (node tests killed 20, the oracle 7). The survivor swaps `a` for `b` at the end of the AGM, which hold the same value once the loop stops: equivalent.
- Browser: 24 of 24 checks; a deliberate colour swap made the pixel check fail (4096 wrong), so the check can fail.
- Screenshots read: desktop trace, field loop (the loop opens, flipping near a field of -0.9 at T = 1.5) and phone width.

## Not verified

Only Chromium. No touch device. The look and feel of painting was judged from screenshots. Slow-phone speed at 128 x 128 is untested. Onsager's formulas rest on my memory; the oracle recomputes them with a different integration but from the same formulas, so a wrong formula that I remembered identically would pass (the limits, the value at Tc and the low-temperature series are independent). No person has used it.

Related: [[Curie Dish]] · [[Curie Dish - Origin & Decisions]] · [[Curie Dish - Lessons & Observations]]
