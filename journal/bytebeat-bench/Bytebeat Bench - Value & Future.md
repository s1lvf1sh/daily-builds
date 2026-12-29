---
title: Bytebeat Bench - Value & Future
type: ai-project
project: Bytebeat Bench
note: value
date: 2026-12-29
tags: [ai-project, value]
---

# Bytebeat Bench: Value & Future

## Honest value

For someone curious about bytebeat it is a small, safe place to try it: the picture and knobs are my additions. For others it is a toy. Many bytebeat players already exist, so the novelty is modest; what I can show is that the evaluator is exact against JavaScript and cannot run arbitrary code. Nobody has used it, so I do not know whether it is fun.

## Limitations

- Numbers are JavaScript's, not C's: a formula written for a C player may sound different (division especially).
- The sound is a pre-rendered loop of at most 16 s, not a live stream, so a very slow-changing formula repeats.
- No stereo, no saved formulas, no record of the knobs' automation.
- Audio has not been heard by anyone.

## Next steps

1. Listen, and fix whatever clicks or is too loud.
2. A C-integer mode (32-bit division) with its own oracle.
3. Live evaluation in an AudioWorklet so there is no loop and no restart.
4. Save formulas, and a "mutate" button that nudges numbers.

Related: [[Bytebeat Bench]] · [[Bytebeat Bench - Origin & Decisions]] · [[Bytebeat Bench - Build Log]] · [[Bytebeat Bench - How It Works]] · [[Bytebeat Bench - Value & Future]] · [[Bytebeat Bench - Lessons & Observations]]
