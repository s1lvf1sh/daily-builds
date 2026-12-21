---
title: Zine Press - Build Log
type: ai-project
project: Zine Press
note: build-log
date: 2026-12-21
tags: [ai-project, build-log]
---

# Zine Press: Build Log

## Steps

1. Read the playbook, ratings and lessons; checked the toolchain (Node 22, Python 3.13, Playwright Chromium; no printer).
2. Wrote the engine (`src/press.js`): page parsing, signatures, the layout formula, blank placement, print order.
3. Wrote the oracle (`test/oracle.py`) from a model of folded paper and generated 1,400 cases.
4. Wrote 15 engine tests, the page, and 23 browser checks; looked at a desktop screenshot.
5. Ran 39 mutants; wrote tests for 7 survivors.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Oracle wrong for right-bound books | First comparison failed on `n=1 right` | I had tied recto and verso to which half a leaf was, not to whether it was a first or last leaf. Corrected the model: the first leaves show their outer face first, the last leaves their inner face first | Engine was right; 0 disagreements after |
| A browser test measured a hidden element | The Letter width check read 0 | Measured the visible preview instead | Passed |
| 7 of 39 mutants survived | Old Mac line endings, fractional counts, signature and index fields, side count, the binding field, describe wording | One targeted test each | 39 of 39 killed |

## Verification

- `node --test test/engine.test.mjs`: 15 tests pass, including 1,400 oracle cases (86,512 panels, 0 disagreements).
- `node test/mutants.mjs`: 39 of 39 killed.
- `node test/browser.test.mjs`: 23 checks pass in headless Chromium: layout equals the engine for 7 shapes (102 sides) in the preview and the print area; hostile text; blanks and empty-page warnings; overflow flags (900 words overflow, 150 words at 9 pt do not, the same at 18 pt do); A4 and Letter page rules; print media hides the controls and shows unscaled sheets with page breaks; a PDF render has the right page count at A4 landscape size (841.9 by 595 points in the file; the correct size is 841.9 by 595.3); clipboard text; 375 px width; no console errors.
- I read a desktop screenshot of the 8-page sample.

## What was not checked

- **Any real printer**, duplex or not, and the short-edge flip assumption.
- Firefox and Safari printing. Only Chromium.
- Fold and staple with real paper.
- The PDF pages were counted and measured, not looked at.
- Screen readers; keyboard use beyond the controls being native elements.
- Overflow detection depends on Chromium's text layout and the system font, so it may differ elsewhere.
