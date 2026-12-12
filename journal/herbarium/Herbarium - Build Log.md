---
title: Herbarium - Build Log
type: ai-project
project: Herbarium
note: build-log
date: 2026-12-12
tags: [ai-project, build-log]
---

# Herbarium: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Mutants] --> E[Page] --> F[Browser] --> G[Document]
```

## Steps

1. Read the playbook, ratings, scale, lessons and feedback. Toolchain: Node 22, Python 3.13, Playwright Chromium, no numpy.
2. Wrote `src/engine.js`: sanitiser, derivation with a symbol cap, turtle, mutation, crossing, codec, SVG.
3. Wrote the Python oracle and a Node dump script it drives.
4. Wrote 13, later 18, Node tests; wrote the mutant runner.
5. Built the page (grid of twelve, big view with editor, shelf) and a browser test.
6. Looked at a desktop screenshot, saw bare sticks among the twelve, and tightened viability.
7. Wrote notes and rated.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Infinite loop when closing brackets under a length cap | The first oracle run hung for 100 s with no CPU use; a hostile string like `[[[[` with a limit of 3 never ended | Rewrote the sanitiser to stop adding symbols once the closed-up result would pass the limit | Terminates; equals a simple spec when nothing overflows |
| Hand-written fixtures had the wrong number of fields | `IndexError` in the oracle | Fixed the strings | Passed |
| My dragon-curve test assumed `2^n - 1` and ran past the cap | Test expected 512, got 256 | The axiom adds one stem, so it is `2^n`, and the cap stops it at n = 9 | Test limited to n of 8 |
| Mutating a plant that draws nothing could return another dead plant | A new crossing test failed | If no viable mutant is found and the parent is not viable, return a fresh random plant | Passed |
| 11 of 49 mutants survived the first run | Cap boundary, length limits, crossing mixing, SVG flip and others | Added tests for each; one mutant was equivalent and removed | 50 of 50 (the list was then extended by one) |
| Twelve tiles included bare sticks | Seen in a screenshot | Viable now needs a branch | Tiles show branching plants |
| A browser test expected one plant from `x|||||` | It is a legal six-field genome | Fixed the expectation | Passed |

## Verification

- `node --test test/engine.test.mjs`: 18 pass, 0 fail.
- `python3 test/oracle.py 500`: genomes checked 503, hostile strings 600 (224 exact), children 300, svgs 20, failures 0.
- `python3 test/mutants.py`: killed 50 of 50.
- `node test/browser.mjs`: all browser checks passed (31 checks, desktop Chromium; 320 and 375 px widths and dark mode included).
- Looked at a desktop screenshot of the full page.

## Not verified

- No person used it. Delight and Use are guesses.
- I looked at one desktop screenshot; I did not read the phone and dark screenshots by eye (only their scroll width and background colour were asserted).
- Only Chromium; no Firefox or Safari; no touch.
- The clipboard copy and the exported SVG in other programs were not tested; the SVG was parsed as XML only.
- Whether the bred plants stay interesting over many generations was not measured.
- The oracle shares an author and a spec with the engine.

Related: [[Herbarium]] · [[Herbarium - Origin & Decisions]] · [[Herbarium - Lessons & Observations]]
