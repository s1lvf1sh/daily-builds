---
title: Liars' Lodge - How It Works
type: ai-project
project: Liars' Lodge
note: how-it-works
date: 2026-12-28
tags: [ai-project, architecture]
---

# Liars' Lodge: How It Works

## Files

| File | Job |
|---|---|
| `src/lodge.js` | The engine: statements, solver, generator, hints. Works in the page (`window.Lodge`) and in Node |
| `src/ui.js` | The page: seats, buttons, messages, streak in `localStorage` |
| `index.html` | Layout and style, light and dark |
| `test/engine.test.mjs` | 15 Node tests |
| `test/gen_cases.mjs`, `test/oracle.py` | Dump puzzles as English text, then check them in Python |
| `test/mutants.mjs` | 37 deliberate engine bugs |
| `test/browser.test.mjs` | Real Chromium with a tiny static server |

## Model

A seating is an array of booleans, true for a knight. A guest is consistent when their kind equals the truth of their own statement (a knight says something true, a knave something false). A puzzle is solved when every guest is consistent. With at most 7 guests, `solutions()` simply tries all 2^n seatings.

## Statements

Seven kinds: one guest's kind, two guests the same or different, two literals joined by and, or, or if-then, and a count of knaves. They are small data objects with an evaluator and a wording function. Guests never mention themselves, except that "of us" in a count includes the speaker.

## Generator

From a seed (`seed * 8 + level`, through mulberry32) it picks a hidden seating, gives each guest a random statement that is true for that guest's hidden kind, counts the solutions and, while there is more than one, re-rolls one guest's statement up to 12 times and keeps the candidate that leaves the fewest. It stops when exactly one solution is left, and starts over after 60 rounds. Level sizes are 4, 5, 6, 7 guests. Generating a puzzle takes about 1 ms.

## Hints and checks

`localCheck(i, v)`: with the current marks, try every completion of the unmarked guests; if guest i's statement has the same truth value in all of them and it disagrees with v, then v is impossible for i. That is a reason a person can follow, so it is used first. If no guest is settled that way, the hint names the guest in the only remaining seating and says honestly that a guess is needed. `violations()` lists marked guests whose own statement already rules out their mark. If no seating fits at all, the hint reports the marks as contradictory.

## Performance

At 7 guests the solver checks 128 seatings of 7 statements. Instant.

Related: [[Liars' Lodge]] · [[Liars' Lodge - Build Log]] · [[Liars' Lodge - Value & Future]]
