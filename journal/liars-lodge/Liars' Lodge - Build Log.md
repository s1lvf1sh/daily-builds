---
title: Liars' Lodge - Build Log
type: ai-project
project: Liars' Lodge
note: build-log
date: 2026-12-28
tags: [ai-project, build-log]
---

# Liars' Lodge: Build Log

## Timeline (28 Dec 2026)

1. Read the playbook, ratings, scale and lessons. Ran the duplicate check (five ideas) and chose the knights-and-knaves game.
2. Wrote the engine (`src/lodge.js`): seven statement types with their English wording, a brute-force solver over all seatings, a hill-climbing generator, local-deduction hints, a mark checker.
3. Wrote the Python oracle and a case generator. First run: 600 puzzles, 0 mismatches on solutions, hints, violations and the "straight deduction" flag.
4. Wrote the page (`index.html`, `src/ui.js`), then the browser test.
5. Ran the mutation script, then added tests for the survivors that were real.

## What went wrong

- A shell command of mine started with `cat > file` and no heredoc, so it waited for input until the 120 s limit. About two minutes lost. The engine file had been written before it, so nothing broke.
- Two of my hand-written expectations were wrong: I thought a lone guest saying "Exactly 1 of us is a knave" had a solution (it is a paradox, so none), and I got a mark-check expectation backwards. Both found by running the tests; I corrected the expectations, not the engine.
- The hint wording was upside down on the first version of the page: "If Di were a knight, the statement would have to be false". It was only visible in a screenshot, since the browser test originally checked the kind word and not the reasoning. I fixed it and added two tests that check the whole sentence on a puzzle that gives a single-statement hint.
- "1 hints" was a plural slip, also fixed, and tested.
- The first mutation run caught 26 of 37. Tests added for pair statements, count ranges, the four level sizes, empty marks and forced hints raised it to 29. One survivor showed my "every seating that fits agrees" check was redundant, since a unique puzzle has at most one fitting seating; I simplified the code and the hint text, which now says honestly that a guess is needed. Final: 30 of 37.

## Results

- `node --test test/engine.test.mjs`: 15 tests pass.
- Oracle: 600 puzzles (150 at each of 4 levels), all with exactly one solution, equal to the engine's. 6,000 hint cases (2,756 single-statement, 1,025 guess-needed, 2,173 contradiction reports, 46 done) and 6,000 mark checks (2,106 violations found) agree. 29 of the 600 puzzles are solved by single-statement deduction alone.
- Mutants: 30 of 37 caught (takes about 8 seconds). Survivors: `fit check`, `unique loop`, `reroll keeps best`, `seed mix`, `rng mix`, `violations marked`, `solved needs all`. I believe each is equivalent or unobservable: the first four only change which puzzle comes out or how fast the search finishes (a puzzle is accepted only if it has exactly one solution either way); the last two sit behind another guard that gives the same result. I did not prove this.
- Browser: 30 checks in headless Chromium: statements on the page equal the engine's, hints are right and well worded, a wrong seating is not a win, a right one is and is remembered, following hints alone solves all four levels, the controls work, a hostile hash falls back to a normal puzzle, no horizontal overflow at 375 px, no console errors. I read a desktop screenshot.

## What was not checked

- Whether anyone enjoys the puzzles or finds the difficulty right. Only 29 of 600 puzzles are settled by single statements, so most need a trial guess; I have not measured how long a person takes.
- Firefox, Safari, touch, screen readers, high contrast. Light mode only in the screenshot; the dark scheme is untested visually.
- The mobile screenshot was taken but I did not read it.
- Seeds above 99,999,999 and level 3 generation time on slow phones (about 1 ms per puzzle here).

Related: [[Liars' Lodge]] · [[Liars' Lodge - Origin & Decisions]] · [[Liars' Lodge - How It Works]]
