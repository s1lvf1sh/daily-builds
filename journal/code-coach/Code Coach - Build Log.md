---
title: Code Coach - Build Log
type: ai-project
project: Code Coach
note: build-log
date: 2027-01-02
tags: [ai-project, build-log]
---

# Code Coach: Build Log

## Process

```mermaid
flowchart LR
  A[Duplicate check] --> B[Engine] --> C[Python oracle] --> D[Page] --> E[Browser run] --> F[Mutation run] --> G[Document]
```

## Steps

1. Ran the duplicate check for five ideas and chose Mastermind with a coach.
2. Wrote `src/engine.js`: feedback, candidate filtering, split analysis, the coach's pick, whole games, a blame finder for contradictory rows and a seeded daily code.
3. First sweep: the coach solved all 1,296 codes in 30 s, at most 5 guesses, mean 4.454, opening A A B B (the classic opening).
4. Wrote `test/oracle.py` and `test/engine.test.mjs`.
5. Wrote the page and `test/browser.mjs`; looked at screenshots at 1000 px and 390 px wide.
6. Ran `test/mutate.mjs` on a temporary copy of the engine.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Hand-worked expectation wrong | I expected 14 reply classes for the opening guess; the engine and a recount say 13 (1 black 3 white cannot happen for A A B B) | Fixed the test, not the engine | Passes |
| Float noise | Expected size compared as 61.00000000000001 against 61 | Round the product before comparing | Passes |
| Browser test filled a full draft | After "Coach's pick" the draft was full, so further palette clicks did nothing | Test clears first | Passes |
| Stray controls | The black/white stepper showed in play mode after switching tabs, because `display` beat `hidden` | Added `[hidden]{display:none!important}` | Gone in the phone screenshot |
| Stale reply after undo | Undo left an impossible 3-1 reply in the stepper | Undo and Clear reset it | Later rows can be added |
| Mutation patterns | First run had a pattern that matched nowhere | Checked every pattern matches exactly once before running | All matched |

## Verification

- `node --test test/engine.test.mjs`: 12 tests pass (the 1,296-code sweep reports `{"1":1,"2":6,"3":64,"4":557,"5":668}`, mean 4.454).
- `node test/browser.mjs`: passes; the helper game finished in 5 rows.
- I made checks fail on purpose in the mutation run: 30 of 33 engine mutants are caught (24 on the first run, 6 more after adding tests for survivors); the 3 survivors are equivalent by reasoning (a pick for two candidates that both give the same result, a tie comparison that can never tie because the code number is in the key, and a cache of the opening pick that only saves time).
- Screenshots looked at: play, solved, helper, contradiction and phone width. No sideways scroll at 390 px.

## Not verified

- Nobody but me has played it, so Delight and Use are guesses.
- Only Chromium; no Safari or Firefox, no screen reader.
- The 4-peg, 8-colour size in the browser (engine only; the first pick takes about a second).
- The claim "at most 5 guesses" is a published result I am relying on from memory; the oracle confirms the engine equals the written rule, and my own sweep shows 5, which is the evidence here.

Related: [[Code Coach]] · [[Code Coach - Origin & Decisions]] · [[Code Coach - Lessons & Observations]]
