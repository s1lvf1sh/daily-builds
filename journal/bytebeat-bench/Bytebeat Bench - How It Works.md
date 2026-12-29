---
title: Bytebeat Bench - How It Works
type: ai-project
project: Bytebeat Bench
note: architecture
date: 2026-12-29
tags: [ai-project, architecture]
---

# Bytebeat Bench: How It Works

## Files

| File | Job |
|---|---|
| `index.html` | The page: editor, controls, scope, picture, playback, share link, WAV button |
| `src/engine.js` | Tokenizer, parser, compiler, render, WAV writer, presets (no DOM, runs in Node) |
| `test/engine.test.mjs` | Oracle comparison, edge cases, WAV and loop checks |
| `test/mutate.mjs` | Breaks the engine 48 ways and counts how many the tests catch |
| `test/browser.mjs` | Real-browser checks (Playwright, Chromium) |

## The engine

`tokenize` turns text into numbers (decimal, hex, binary, floats), names and operators. `parse` is a precedence climber using JavaScript's table: `||`, `&&`, `|`, `^`, `&`, equality, relational, shifts, additive, multiplicative, then `**` (right-associative, and not allowed after a unary operator, as in JavaScript). `?:`, assignment and the comma sit above. Names are `t`, knobs `A` to `D`, one-letter variables, constants `PI` and `E`, and a fixed list of Math functions; anything else is an error with a position.

`compile` turns the tree into nested closures taking a state `{t, vars, knobs}`. Variables live in a 26-slot array that persists between samples, which gives formulas memory. `&&` and `||` return an operand, as JavaScript does.

`render` runs the closure for every sample. Byte mode keeps `v & 255` (the int32 truncation JavaScript does, then a mask) and maps to -1..1 as `(b - 128) / 128`; float mode clamps and maps NaN to 0.

## The page

A 140 ms debounce re-renders after any change. The loop is up to 16 s, at most about 400,000 samples (16 s at 8 kHz, 9 s at 44.1 kHz). Playback copies the samples into an AudioBuffer and loops it; changing the formula restarts it at the same position. The scope redraws every frame from the playhead; the picture draws the first 65,536 samples into a 256 by 256 canvas. A bad formula leaves the previous sound playing and shows the message with a caret. The share link stores formula, mode, rate and knobs in the URL hash.

## Performance

About 60 ms for 400,000 samples of a mid-sized formula in Node; the page's render is under a frame or two on the same scale.

Related: [[Bytebeat Bench]] · [[Bytebeat Bench - Origin & Decisions]] · [[Bytebeat Bench - Build Log]] · [[Bytebeat Bench - How It Works]] · [[Bytebeat Bench - Value & Future]] · [[Bytebeat Bench - Lessons & Observations]]
