---
title: Flour Ledger - Build Log
type: ai-project
project: Flour Ledger
note: build-log
date: 2026-12-27
tags: [ai-project, build-log]
---

# Flour Ledger: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Build] --> C[Measure] --> D[Tune] --> E[Verify] --> F[Document]
```

## Steps

1. Read the playbook, ratings, lessons and feedback; checked the toolchain (Node 22, Python 3.13, Playwright Chromium; no numpy).
2. Ran the duplicate check on five ideas (see the Origin note) and chose the baker's tool.
3. Wrote the engine (`src/ledger.js`): validation, batch maths, rounding, recipe reading, temperature, link encoding.
4. Wrote the oracle (`test/oracle.py`) in exact fractions, with brute-force rounding and recipes built from exact quantities.
5. Wrote 26 engine tests, the page, and 34 browser checks. Looked at screenshots of the page and its print view.
6. Ran 77 engine mutants, added tests for the survivors, ran them again.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Oracle gram constants wrong | 300 recipes failed; flour total 704 g against 1,399 g | Pound and ounce constants in `oracle.py` were 1,000 times too large (45359237/100000 is already grams); fixed there | All 300 pass. The engine was right; the oracle was the bug |
| Round-key mismatch | A test read `undefined` | Python printed `1/10`, JS printed `0.1`; keyed on the step's denominator | Fixed in the test and oracle |
| My hand-worked example was wrong | Browser check expected salt 12 g, page showed 11 g | Exact values are 578.03, 404.62, 11.56, 5.78 g. Rounding 11.56 up would make 1,001 g; the engine gives 11 and 6 for yeast. Corrected my expectation | Test now explains it |
| Shares check assumed a new flour causes an error | A new flour starts at 0%, so the sum stays 100 | Test now sets it to 50 first | Fixed |
| Removing a flour leaves a share that misses 100 | Sheet showed an error | Kept: the error is shown and the "make shares add to 100%" button fixes it; test covers it | By design |
| 10 mutants survived a mid-way run (67 of 77; earlier rounds had already added boundary tests) | Boundary checks, classification words, merge of same-name flours, link caps | Added boundary, classification, merge, link and temperature tests; removed a redundant `!s.target` check that another check covered | 77 of 77 |
| A "round floor" mutant was equivalent | Ceil followed by taking back from the smallest remainders gives the same answer | Dropped that mutant | Not counted |

## Verification

- `node --test test/engine.test.mjs`: 26 tests, 0 failures. Oracle comparison: 600 formulas, 6,593 amounts; 1,814 brute-force rounding checks, largest move of any line 0.95 grid step; 300 recipes, 104 with a starter.
- `node test/mutants.mjs`: 77 of 77 caught. The script first runs the unmutated tests, and refuses to run if a mutant pattern is not found exactly once. A mutant that makes code loop forever counts as caught when the test run times out.
- `node test/browser.test.mjs`: 34 checks in headless Chromium (screenshots read: default page, print view, 375 px).
- Made tests fail on purpose through the mutants (for example, 'litre', 'pf water limit', 'starter split').

## Not verified

- No baker has used it; nobody checked the cook sheet against a real bake.
- The preferment convention (same flour blend) and the water-temperature rule are conventions I retyped in tests; no outside source was compared.
- Firefox and Safari, touch input, a real printer, and a screen reader were not tried. The print check is Chromium's print emulation and a PDF page count.
- The preset recipes are plausible, not tested loaves.
- Dark mode was checked for the page background only, not for contrast.

Related: [[Flour Ledger]] · [[Flour Ledger - Origin & Decisions]] · [[Flour Ledger - Lessons & Observations]]
