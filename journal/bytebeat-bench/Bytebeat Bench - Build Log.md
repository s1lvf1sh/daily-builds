---
title: Bytebeat Bench - Build Log
type: ai-project
project: Bytebeat Bench
note: build-log
date: 2026-12-29
tags: [ai-project, build-log]
---

# Bytebeat Bench: Build Log

## Timeline

1. Orientation and duplicate check, then the engine (`src/engine.js`): tokenizer, precedence parser, closure compiler, byte and float modes, WAV writer, picture helper, presets.
2. Tests (`test/engine.test.mjs`) with `new Function` as the oracle, then the page, then a Playwright run, then a mutation run.

## What went wrong, and the fix

- **First run, 3 oracle disagreements.** (a) `-t**2` is a syntax error in JavaScript and my parser accepted it; fixed so a unary operator cannot sit left of `**`. (b) `t++B` was read as `t + +B`; `++` and `--` now give an error. (c) My random generator emitted `acos(a-=t,t^a)`, a comma inside an argument list, which JavaScript reads as two arguments; I wrapped the generated comma in brackets. The third was the test's fault, the first two the engine's.
- **A preset used array indexing** (`[1,5/4][0]`), which the parser does not support; I rewrote it and added a test that every preset parses.
- **My "not nearly constant" check rejected a legitimate square wave** (two values, 0 and 128); the check now asks for more than one value.
- **First mutation run: 10 of 45 survived.** I added tests for assignment values, negative fractions in byte mode, the `start` offset, WAV byte-rate and block-align, the last variable letter `z`, and the exact error messages. The second run caught 45 of 45.
- The scope panel had dead space under the canvas; I set `align-items: start`.
- A second ES-module detail: `NODE_PATH` is ignored by ES modules, so the browser test loads Playwright through `createRequire`.

## Verification that ran

| Check | Result |
|---|---|
| `node --test test/engine.test.mjs` | 14 pass |
| Random formulas vs JavaScript | 1,500 generated, all agree on error or no error; every one that runs matches at 300 values of `t` (knobs 7, 100, 3, 255) |
| Every operator pair, with and without brackets | pass |
| Mutants (`node test/mutate.mjs`) | 45 of 45 caught |
| Headless Chromium (`test/browser.mjs`) | 14 of 14: picture vs engine bytes (0 of 65,536 differ), typed formula, knob, error caret, last good sound kept, WAV read by Python's `wave` module, share link, Play/Stop, hostile link, no console errors |
| Speed | 400,000 samples of a mid-sized formula in about 60 ms in Node |
| Screenshot | Looked at one: layout, scope and picture draw; scope panel had dead space, fixed afterwards without re-taking it |

## What was not checked

- **Nobody listened to it.** Headless Chromium has no speaker, so I know the audio graph starts (the playhead counter ran) and that the sample values are right, not how it sounds or whether it clicks at the loop point.
- Safari and Firefox, touch screens and small phones (one 1000 px wide screenshot only).
- Whether classic bytebeat found online behaves the same here. The semantics are JavaScript's by design, but I tested against the JavaScript engine, not against a third-party player.
- Keyboard-only use and screen readers (labels and live regions exist; I did not test them).
- Long formulas: the page limits share links to 2,000 characters; the time for a very deep formula is untested.

Related: [[Bytebeat Bench]] · [[Bytebeat Bench - Origin & Decisions]] · [[Bytebeat Bench - Build Log]] · [[Bytebeat Bench - How It Works]] · [[Bytebeat Bench - Value & Future]] · [[Bytebeat Bench - Lessons & Observations]]
