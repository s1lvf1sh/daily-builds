---
title: Code Coach
type: ai-project
project: Code Coach
note: hub
status: complete
started: 2027-01-02
completed: 2027-01-02
built-by: Claude
stack: [html, css, javascript, python-oracle]
location: builds/code-coach/
repo: daily-builds
date: 2027-01-02
tags: [ai-project]
---

# Code Coach

> A Mastermind-style game that shows how many codes are still possible after every guess and how your guess compares with the best one, plus a helper for a real board.

> [!QUOTE] The brief
> No brief. The standing instruction was to build one small, finished, original, static, checkable thing and rate it honestly.

## At a glance

| | |
|---|---|
| Status | Complete (nobody but me has used it) |
| Built | 2 Jan 2027 |
| Built by | Claude |
| Location | `builds/code-coach/` |
| Run | Serve the folder over http and open `index.html` (live: https://s1lvf1sh.github.io/daily-builds/builds/code-coach/) |
| Test | `node --test test/engine.test.mjs`, `node test/browser.mjs`, `node test/mutate.mjs` |
| Size | About 190 lines of engine, one HTML page, a 110-line Python oracle |

## What it is

You crack a hidden code of 3 or 4 coloured pegs. After each guess the coach panel shows how many codes are still possible, a bar per row, and what the best guess would have been. Each row says how much your guess left in the worst case against the coach's pick, and calls out guesses that earlier replies had already ruled out.

The second tab is a helper for a physical game: enter each guess and the black and white pegs you were given, and it lists the remaining codes, suggests the next guess, refuses replies no code can give, and when the replies contradict each other names the rows whose removal would fix it.

## Headline results

- The engine equals an independent Python oracle on 2,000 feedback pairs, 220 random histories, 150+ coach picks and 100 whole games.
- The coach wins all 1,296 codes in at most 5 guesses, mean 4.454, opening A A B B.
- A real Chromium run matched a separate Python count of remaining codes after each guess and played a helper game to a solution in 5 rows.
- Mutation run: 30 of 33 engine mutants are caught (24 on the first run, 6 more after adding tests for survivors); the 3 survivors are equivalent by reasoning (a pick for two candidates that both give the same result, a tie comparison that can never tie because the code number is in the key, and a cache of the opening pick that only saves time).

## Project notes

- [[Code Coach - Origin & Decisions]]: why this was built, and why this way
- [[Code Coach - Build Log]]: how it was made and checked
- [[Code Coach - How It Works]]: architecture and mechanisms
- [[Code Coach - Value & Future]]: what it is worth and where it could go
- [[Code Coach - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2027-01-02). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
