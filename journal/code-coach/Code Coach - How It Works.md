---
title: Code Coach - How It Works
type: ai-project
project: Code Coach
note: how-it-works
date: 2027-01-02
tags: [ai-project, architecture]
---

# Code Coach: How It Works

## Overview

Every code is a number from 0 to colours^pegs - 1, read as digits in base `colours`. The page holds a list of (guess, reply) rows; everything else is computed from that list.

## Architecture

```mermaid
flowchart TD
  H[History of guesses and replies] --> C[candidates: codes matching every reply]
  C --> A[analyse: split of a guess over the candidates]
  C --> P[coachPick: best guess over all codes]
  H --> B[blame: rows to remove if no code fits]
  P --> U[Page: counts, bars, notes, suggestion]
  A --> U
```

## File map

| File | Role |
|---|---|
| `index.html` | The page: play and helper tabs, board, coach panel |
| `src/engine.js` | All the logic, no DOM |
| `test/engine.test.mjs` | Engine against the oracle, sweep, limits |
| `test/oracle.py` | Independent Python program |
| `test/browser.mjs` | Real Chromium run |
| `test/mutate.mjs` | Breaks the engine one line at a time |

## Core mechanisms

- **Feedback.** Black is the number of positions that match; white is the sum over colours of the smaller count in guess and code, minus black. The reply is stored as `black * (pegs + 1) + white`.
- **Remaining codes.** Filter all codes by each row: keep a code if giving that guess to it would produce the recorded reply.
- **Coach pick.** For every one of the codes, count how it splits the remaining ones. Lowest worst class wins; ties go to a guess that could be the answer, then the smaller sum of squares, then the lowest number. The opening pick is cached.
- **Blame.** If nothing fits, remove each row in turn and list the rows whose removal leaves something.
- **Impossible replies.** A reply is refused if black plus white exceeds the pegs, or if it is all-but-one black with one white.
- **Daily code.** A 32-bit hash of the text `coach <date> <size>` feeds a small generator.

## Performance

4 pegs, 6 colours: the opening pick takes about 0.15 s and later picks are faster. The whole 1,296-game sweep takes about 30 s. 4 pegs, 8 colours is 4,096 codes, so the opening pick scans 4,096 by 4,096 replies (not timed in a browser).

Related: [[Code Coach]] · [[Code Coach - Origin & Decisions]]
