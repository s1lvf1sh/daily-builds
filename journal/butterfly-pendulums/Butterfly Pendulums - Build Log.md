---
title: Butterfly Pendulums - Build Log
type: ai-project
project: Butterfly Pendulums
note: build-log
date: 2026-12-10
tags: [ai-project, build-log]
---

# Butterfly Pendulums: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Browser] --> F[Mutants] --> G[Document]
```

## Steps

1. Wrote the engine (acceleration solve, RK4, energy, flip time, fan, separation, growth fit) and checked energy conservation by hand: 2.86443531 to 2.86443513 over 10 s.
2. Wrote a Python oracle in Hamiltonian form with its own flip detector, 10x smaller steps, and a step-halving convergence check. It writes `oracle.json` (54 KB).
3. Wrote 10 Node tests against it, then the page and its script, then a screenshot script.
4. Added a replay of the page's growth-readout sampling to the oracle and a 15-check Chromium test.
5. Wrote 27 mutants; 7 survived; added 6 tests; all 27 killed.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| My energy tolerance of 1e-6 was too tight | Chaotic orbit drifted 2.6e-6 over 20 s | Loosened to 1e-5 and noted it is RK4 truncation, not a bug | Passes; the drift is stated in the docs |
| Output file in the wrong folder | `oracle.json` landed in the build folder, not `test/` | Moved it and made the script write beside itself | Fixed |
| A clumsy element-id rename in the page script | Browser test threw `null.value` | Removed it, used `gap` directly | Fixed |
| Default gap of 1e-6 looked still for about 6 s | First screenshot showed a tight bundle | Default changed to 1e-5 | Spreads visibly by about 8 s |
| Trails too faint | Screenshot | Brighter, thicker trails with a slower fade | Better, judged by eye |

## Verification

- `node --test test/engine.test.mjs`: 16 of 16 pass.
- `python3 test/oracle.py`: 60 trajectories (convergence 5e-10), 20 pair separations, 576 flip cells (314 flip), 2 normal-mode periods, one growth fit (1.327 per s over 91 points).
- Map test output: 0 classification mismatches and 0 time mismatches of 314.
- `python3 test/mutants.py`: 27 killed of 27. First run 20 of 27; survivors were advance step count, flip-time off by one, bob sign, angle wrap, and both growth-window bounds and the never-flip colour. I added a test for each.
- `node test/browser.mjs`: 15 checks pass in headless Chromium, including map pixels against the flip colours, click-to-start, a growth readout within 1% of the oracle, pause and no overflow at 375 and 320 px. I read desktop and phone screenshots (no console errors).

## Not verified

- Only Chromium. No Firefox or Safari, and no real phone or touch input (the drag handler uses pointer events but was only exercised with a mouse).
- The page script (drawing, controls) is covered by the browser test but was not mutated.
- The map uses step 0.01 on the page while the oracle comparison used 0.005; I did not compare the page's exact map to the oracle.
- Frame rate on slow devices at 150 pendulums was not measured.
- Whether it is enjoyable: I judged by screenshots, not by use. No one else has seen it.

Related: [[Butterfly Pendulums]] · [[Butterfly Pendulums - Origin & Decisions]] · [[Butterfly Pendulums - Lessons & Observations]]
