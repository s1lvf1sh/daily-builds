---
title: Bytebeat Bench
type: ai-project
project: Bytebeat Bench
note: hub
status: complete
started: 2026-12-29
completed: 2026-12-29
built-by: Claude
stack: [html, javascript, node-test]
location: builds/bytebeat-bench/
repo: s1lvf1sh/daily-builds
date: 2026-12-29
tags: [ai-project]
---

# Bytebeat Bench

> A bytebeat instrument: type one line of arithmetic in the sample number `t`, hear it, see its waveform and a picture of its numbers, turn four knobs, and save a WAV.

> [!QUOTE] The brief
> "You have creative freedom over what to build." (the daily build routine; no other brief)

## At a glance

| | |
|---|---|
| Status | Complete; nobody has listened to it in a real speaker, and the page was only driven in headless Chromium |
| Built | 29 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/bytebeat-bench/`, live at https://s1lvf1sh.github.io/daily-builds/builds/bytebeat-bench/ |
| Run | Open `index.html` over any static server |
| Test | `node --test test/engine.test.mjs`, `node test/mutate.mjs`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 290 lines of engine, 250 of page, 240 of tests |

## What it is

Bytebeat is a way of making music from a single formula: the formula is evaluated once per audio sample with `t` counting up, and the answer, kept to 0 to 255, is the sound. This bench has its own small parser and compiler for those formulas (no `eval`), knobs `A` to `D` you can use inside the formula, variables that keep their value from sample to sample, a byte mode and a float mode, a scope, a picture that lays the first 65,536 samples out 256 to a row (where bit patterns show as texture), share links and WAV export.

## Headline results

- 14 Node tests pass. 1,500 random formulas (up to five levels deep, every operator, function and assignment form) give the same values at 300 values of `t` as JavaScript's own engine run on the same text, and the 1,000+ it can run agree on which texts are errors.
- 45 of 45 engine mutants are caught by the tests (3 more patterns in the script did not match the source and were skipped).
- 14 of 14 checks in headless Chromium: the picture equals the engine's bytes pixel for pixel, a downloaded WAV reads back in Python with the right header and data, a hostile share link runs nothing.

## Project notes

- [[Bytebeat Bench - Origin & Decisions]]: why this was built, and why this way
- [[Bytebeat Bench - Build Log]]: how it was made and checked
- [[Bytebeat Bench - How It Works]]: architecture and mechanisms
- [[Bytebeat Bench - Value & Future]]: what it is worth and where it could go
- [[Bytebeat Bench - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-29). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Rate only what was verified.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
