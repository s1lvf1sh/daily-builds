---
title: Turing Skin - Build Log
type: ai-project
project: Turing Skin
note: build-log
date: 2026-11-30
tags: [ai-project, build-log]
---

# Turing Skin: Build Log

## Process
```mermaid
flowchart LR
  A[Plan] --> B[Search params] --> C[Engine] --> D[Tests + oracle] --> E[Page] --> F[Browser run] --> G[Mutants] --> H[Document]
```

## Steps
1. Read the playbook, ratings, lessons and feedback; chose a Gray-Scott dish (see [[Turing Skin - Origin & Decisions]]). Tools: Node 22, Python 3.11, Playwright Chromium; no numpy.
2. Wrote a Python search for Turing-unstable parameters: the busy steady state must be stable to uniform changes but unstable at some wavenumber. Of the F-K grid searched, 24 points qualified; F = 0.074, K = 0.062 had the largest growth (0.015 per step at wavenumber about 0.49, wavelength about 12.8 cells).
3. Wrote `src/rd.js` (stepper, brush, seed, stats, classify, 2D Fourier spectrum, fixed points, Jacobian, dispersion).
4. Ran the six presets from a small seed and watched what happened (see problems below).
5. Wrote `test/oracle.py` and `test/rd.test.mjs`.
6. Wrote `index.html`, then `test/browser.mjs` and read desktop and phone screenshots.
7. Ran 28 hand-made mutants, added tests for the survivors, ran again.

## Problems and fixes
| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Three presets died | With a 10 x 10 seed, Spots, Cell division and Worms ended empty | Seed 24 x 24 in the test, 14 x 14 on the page (random noise) | Spots and Cell division live; Worms still dead |
| Classic worms recipe dead | F 0.078, K 0.061 died at Du 0.16 for every seed size 16 to 32 | Replaced with Stripes (F 0.058, K 0.0615) after scanning 8 candidates | Stays patterned, feature size 12.9 cells |
| Dying dishes were slow | 4 to 8 s for 5,000 steps against 0.7 s | Flush V below 1e-30 to zero (also in the Python oracle) | Back to 0.7 s |
| Oracle test vacuous | First oracle runs used noise that died in a few steps, so Python and JS agreed trivially, and the 0.3% control moved nothing | Start from an uneven patch on an empty dish and require more than 10 cells above 0.15 after 300 steps | Differences now 0 and the control moves V by more than 1e-4 |
| Shared link lost the recipe | Browser check failed: palette restored, F and K stayed default | The simulation was created before the hash was read; set sim.f and sim.k after reading it | 22 of 22 browser checks pass |
| Mutant survivors | 5 of 28 survived the first tests | Added checks for the brush U value, non-square lapEig, seed placement, exact decay to zero | 1 survivor, which is equivalent |

## Verification
- `node --test test/rd.test.mjs`: 15 tests pass in about 2 s. The Python comparison printed max |JS - Python| = 0.0e+0 and 1,024/1,024 bit-identical cells for each of three parameter sets.
- The linear-theory test compares 12 modes between steps 150 and 300 against the discrete dispersion relation within 0.0015 per step.
- Mutants: 27 of 28 caught; the survivor removes the mean before the DFT, but the DC mode is skipped anyway, so no output changes.
- Headless Chromium: 22 checks, 0 failures. I read the desktop (Maze preset after 6 s) and phone screenshots (375 px).

## Not verified
- That anyone enjoys it or comes back to it; Delight and Use are guesses.
- Touch input on a real device; Firefox and Safari.
- The six recipes' names against what they look like on every seed. I only checked that they stay alive and patterned.
- Long runs of hours; behaviour under a throttled tab.
- The dashed boundary on the map draws a small zig-zag near its nose where the two roots meet (cosmetic, seen in the screenshot, not fixed).
- The oracle shares the model, so it cannot show that Gray-Scott is a good picture of any real animal coat.

Related: [[Turing Skin]] · [[Turing Skin - Origin & Decisions]] · [[Turing Skin - Lessons & Observations]]
