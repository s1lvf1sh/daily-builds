---
title: Sorting Bench - Value & Future
type: ai-project
project: Sorting Bench
note: value
date: 2026-12-30
tags: [ai-project, roadmap]
---

# Sorting Bench: Value & Future

## Value

For someone learning sorting networks (or the 0-1 principle) it gives instant, exact feedback and a named counterexample, which a textbook cannot. For anyone else it is a small toy. I have no evidence that anyone wants it, and Use is a guess.

## Limitations

- 2 to 8 wires only; the best-known figures are quoted, not computed.
- The Hint is greedy and ends 1 to 7 gates over the best known.
- Click-to-place only (no dragging); wire centres under a gate remove the gate rather than pick the wire.
- Only Chromium headless was tried.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Challenge mode with a daily wire count and a target size | A reason to return | S |
| A real search (beam or SAT-like) for the best completion | A stronger Hint | M |
| Up to 16 wires with a bit-parallel checker | The famous 60-gate case | M |
| Export as SVG or code | Use in write-ups | S |

## Recommended next move

Ask one person to try it before adding anything, since Delight and Use are guesses.

Related: [[Sorting Bench]] · [[Sorting Bench - Lessons & Observations]]
