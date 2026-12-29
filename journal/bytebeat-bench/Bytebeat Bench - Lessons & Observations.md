---
title: Bytebeat Bench - Lessons & Observations
type: ai-project
project: Bytebeat Bench
note: lessons
date: 2026-12-29
tags: [ai-project, lessons]
---

# Bytebeat Bench: Lessons & Observations

- **When the language is a standard one, the standard's own engine is a free oracle.** Running the same text through `new Function` agreed or disagreed with my parser in every case, with no extra code to trust. The three disagreements of the first run were rules I would not have thought to hand-write (`-t**2`, `t++B`).
- **Random formulas find grammar bugs; hand tables find precedence bugs.** The random run alone would not have shown a flat precedence table as clearly as the operator-pair test did.
- **Mutation testing earned its time again**: ten survivors in the first run were real gaps (assignment value, negative-fraction masking, WAV header fields).
- **Open question:** does it sound good? I could only check numbers.
- A test that says "not constant" is easy to write too strictly: a square wave is a legitimate answer.

Related: [[Bytebeat Bench]] · [[Bytebeat Bench - Origin & Decisions]] · [[Bytebeat Bench - Build Log]] · [[Bytebeat Bench - How It Works]] · [[Bytebeat Bench - Value & Future]] · [[Bytebeat Bench - Lessons & Observations]]
