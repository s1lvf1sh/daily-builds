---
title: Nonogram Forge - Build Log
type: ai-project
project: Nonogram Forge
note: build-log
date: 2026-12-02
tags: [ai-project, build-log]
---

# Nonogram Forge: Build Log

## Process
```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Python oracle] --> D[Node tests] --> E[Page] --> F[Browser run] --> G[Mutants] --> H[Document]
```

## Steps
1. Wrote the engine: clues, a DP line solver, propagation, a branching counter, generator, repair, hint, share codec.
2. Wrote `oracle.py`: enumerates every grid of four small sizes, groups by clue pair; plus 3000 brute-force line cases.
3. Wrote 13 Node tests. All passed on the first run, which I treated as a reason to run mutants, not as proof.
4. Wrote the page and a Chromium script driving real mouse, keyboard and drag input; read desktop and phone screenshots.
5. Ran 24 hand-made engine mutants.

## Problems and fixes
| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Both toolbars visible at once | Desktop screenshot: play and draw buttons together | `[hidden]` was overridden by `display:flex`; added `[hidden]{display:none!important}` | Fixed, re-screenshotted |
| Daily puzzle was a solid slab (four full rows) | Screenshot of a solved board | Lowered fill density, required 35 to 65 percent fill and at most one solid row and column | Boards have texture |
| Codec accepted sizes above 25 | Mutant survived | Added a test that 26×26 is refused | Killed |
| One mutant I wrote was a no-op | It "survived" because its replacement equalled the original | Counted as invalid, not as a survivor | 23 valid mutants |

## Verification results
- Engine: 13 of 13 tests. Line solver equals brute force on 3000 cases (65 contradictions). Counts equal clue-class sizes for 2845 puzzles drawn from all grids of 3×3, 4×4, 5×4, 4×5 (all unique classes and ambiguous classes sampled; 3×3 complete). Logic never claimed a multi-answer puzzle; some unique puzzles are correctly flagged as needing guessing.
- Browser: 14 of 14 checks in headless Chromium: real clicks solve the daily and it is remembered after reload, right click, drag, Check, Hint, draw verdicts, link round trip, bad link fallback, phone width without horizontal scroll at 375 px, keyboard play, no console errors.
- Mutants: 21 of 23 valid caught (one only by timeout). Survivors are equivalent: "no contradiction detection" in the line solver (a cell with no possible value cannot occur once a full arrangement exists) and "hint returns correct cells" (the following condition already excludes them).

## What was not checked
- Only Chromium; no Firefox, Safari or a real touch device (touch drag is unverified, though the code uses pointer events).
- The oracle reaches only grids of at most 20 cells. For 10×10 and 15×15 the evidence is that the engine's own counter finds a unique logic solution that equals the source picture, which is not independent.
- Repair quality (smallest edit) was not compared with an optimal search; I only checked it ends logic-solvable, in 30 of 30 random 7×7 noise grids within 12 flips.
- No person has played it. Difficulty, fun and whether the random blobs are pleasing are unknown.
- Dark mode and screen readers were not exercised.
